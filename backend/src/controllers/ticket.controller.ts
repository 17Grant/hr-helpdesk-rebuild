import { Response } from 'express';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { generateTicketNumber } from '../utils/ticketNumber';
import { predictCategory } from '../services/ml.service';
import {
  sendTicketAssignedToAgent,
  sendTicketAssignedToEmployee,
  sendTicketResolved,
  sendTicketReassigned,
  sendMLFailureAlert,
} from '../services/email.service';
import { logAction } from '../services/log.service';
import { AppError } from '../middleware/error.middleware';
import xss from 'xss';

// ── CREATE TICKET ─────────────────────────────────────────────
export async function createTicket(req: AuthRequest, res: Response): Promise<void> {
  const { title, description, priority, categoryId } = req.body;
  const files = (req.files as Express.Multer.File[]) || [];

  if (!title?.trim() || !description?.trim()) {
    throw new AppError('Title and description are required');
  }

  const ticketNumber = await generateTicketNumber();
  const attachments = files.map((f) => `/uploads/${f.filename}`);

  const ticket = await prisma.ticket.create({
    data: {
      ticketNumber,
      title: xss(title.trim()),
      description: xss(description.trim()),
      priority: priority || 'MEDIUM',
      categoryId: categoryId || null,
      creatorId: req.user!.userId,
      attachments,
    },
    include: {
      creator: { select: { id: true, name: true, email: true } },
      category: true,
      assignee: { select: { id: true, name: true, email: true } },
    },
  });

  await prisma.ticketHistory.create({
    data: {
      ticketId: ticket.id,
      action: 'created',
      details: `Ticket created by ${ticket.creator.name}`,
      actorName: ticket.creator.name,
      actorRole: req.user!.role,
    },
  });

  await logAction(req.user!.userId, 'TICKET_CREATED', `Ticket ${ticketNumber} created`, req);

  // Auto-categorize if no category provided
  if (!categoryId) {
    setImmediate(async () => {
      await autoCategorizeCAndAssign(ticket.id, ticket.ticketNumber, title, description);
    });
  } else {
    // Auto-assign via round-robin if category set but no agent
    setImmediate(async () => {
      await autoAssignAgent(ticket.id, ticket.ticketNumber, ticket.creator);
    });
  }

  res.status(201).json(ticket);
}

async function autoCategorizeCAndAssign(
  ticketId: string,
  ticketNumber: string,
  title: string,
  description: string
): Promise<void> {
  try {
    const prediction = await predictCategory(title, description);
    const threshold = parseFloat(process.env.ML_CONFIDENCE_THRESHOLD || '0.6');

    if (!prediction) {
      // ML service down
      const adminEmail = process.env.ML_ADMIN_ALERT_EMAIL || 'admin@company.com';
      await sendMLFailureAlert(adminEmail, ticketNumber, 'ML service unreachable');
      return;
    }

    await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        mlCategory: prediction.category,
        mlConfidence: prediction.confidence,
        mlSuggested: true,
      },
    });

    if (prediction.confidence >= threshold) {
      // Apply the predicted category
      const category = await prisma.category.findFirst({
        where: { name: prediction.category, isActive: true },
      });

      if (category) {
        await prisma.ticket.update({
          where: { id: ticketId },
          data: { categoryId: category.id },
        });
        await prisma.ticketHistory.create({
          data: {
            ticketId,
            action: 'category_auto_set',
            details: `Category auto-set to "${prediction.category}" by ML (confidence: ${(prediction.confidence * 100).toFixed(0)}%)`,
            newValue: prediction.category,
            actorName: 'ML System',
            actorRole: 'SYSTEM',
          },
        });
      }

      // Then auto-assign
      const ticket = await prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { creator: { select: { name: true, email: true } } },
      });
      if (ticket) await autoAssignAgent(ticketId, ticketNumber, ticket.creator);
    }
  } catch (err) {
    console.error('Auto-categorize error:', err);
  }
}

async function autoAssignAgent(
  ticketId: string,
  ticketNumber: string,
  creator: { name: string; email: string }
): Promise<void> {
  try {
    // Round-robin: find agent with fewest open tickets
    const agents = await prisma.user.findMany({
      where: { role: 'HR_AGENT', isActive: true },
      include: {
        _count: {
          select: {
            ticketsAssigned: {
              where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
            },
          },
        },
      },
    });

    if (!agents.length) return;

    const leastBusy = agents.sort(
      (a: typeof agents[number], b: typeof agents[number]) => a._count.ticketsAssigned - b._count.ticketsAssigned
    )[0];

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket || ticket.assigneeId) return;

    await prisma.ticket.update({
      where: { id: ticketId },
      data: { assigneeId: leastBusy.id, status: 'IN_PROGRESS' },
    });

    await prisma.ticketHistory.create({
      data: {
        ticketId,
        action: 'auto_assigned',
        details: `Auto-assigned to ${leastBusy.name} (round-robin)`,
        newValue: leastBusy.name,
        actorName: 'ML System',
        actorRole: 'SYSTEM',
      },
    });

    // Send emails
    await Promise.all([
      sendTicketAssignedToAgent(
        leastBusy.email,
        leastBusy.name,
        ticketNumber,
        ticket.title,
        creator.name,
        ticket.priority
      ),
      sendTicketAssignedToEmployee(
        creator.email,
        creator.name,
        ticketNumber,
        ticket.title,
        leastBusy.name
      ),
    ]);
  } catch (err) {
    console.error('Auto-assign error:', err);
  }
}

// ── GET TICKETS ────────────────────────────────────────────────
export async function getTickets(req: AuthRequest, res: Response): Promise<void> {
  const { role, userId } = req.user!;
  const {
    status, priority, categoryId, assigneeId, search,
    page = '1', limit = '20', startDate, endDate,
  } = req.query as Record<string, string>;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const take = parseInt(limit);

  const where: Record<string, unknown> = {};

  // Role-based filtering
  if (role === 'EMPLOYEE') {
    where.creatorId = userId;
  } else if (role === 'HR_AGENT') {
    where.assigneeId = userId;
  }
  // ADMIN sees all

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (categoryId) where.categoryId = categoryId;
  if (assigneeId && role === 'ADMIN') where.assigneeId = assigneeId;
  if (startDate || endDate) {
    where.createdAt = {
      ...(startDate ? { gte: new Date(startDate) } : {}),
      ...(endDate ? { lte: new Date(endDate) } : {}),
    };
  }
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { ticketNumber: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        category: true,
        _count: { select: { comments: true } },
      },
    }),
    prisma.ticket.count({ where }),
  ]);

  res.json({
    tickets,
    pagination: { page: parseInt(page), limit: take, total, pages: Math.ceil(total / take) },
  });
}

// ── GET UNCATEGORIZED ──────────────────────────────────────────
export async function getUncategorizedTickets(req: AuthRequest, res: Response): Promise<void> {
  const tickets = await prisma.ticket.findMany({
    where: { categoryId: null },
    orderBy: { createdAt: 'desc' },
    include: {
      creator: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
    },
  });
  res.json(tickets);
}

// ── GET SINGLE TICKET ──────────────────────────────────────────
export async function getTicket(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { role, userId } = req.user!;

  // id can be ticketNumber (TKT-XXXX) or UUID
  const where = id.startsWith('TKT-') ? { ticketNumber: id } : { id };

  const ticket = await prisma.ticket.findFirst({
    where,
    include: {
      creator: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      category: true,
      comments: {
        where: role === 'EMPLOYEE' ? { isInternal: false } : {},
        include: { author: { select: { id: true, name: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
      history: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!ticket) {
    throw new AppError('Ticket not found', 404);
  }

  // Employees can only see their own tickets
  if (role === 'EMPLOYEE' && ticket.creatorId !== userId) {
    throw new AppError('Forbidden', 403);
  }

  res.json(ticket);
}

// ── UPDATE TICKET ──────────────────────────────────────────────
export async function updateTicket(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { role, userId } = req.user!;
  const { status, priority, categoryId, assigneeId, resolutionNote } = req.body;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      creator: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
    },
  });
  if (!ticket) throw new AppError('Ticket not found', 404);

  // Permission check
  if (role === 'HR_AGENT' && ticket.assigneeId !== userId) {
    throw new AppError('You can only update your assigned tickets', 403);
  }

  const historyEntries: { action: string; details: string; oldValue?: string; newValue?: string }[] = [];
  const updateData: Record<string, unknown> = {};

  if (status && status !== ticket.status) {
    historyEntries.push({ action: 'status_changed', details: `Status changed from ${ticket.status} to ${status}`, oldValue: ticket.status, newValue: status });
    updateData.status = status;
    if (status === 'RESOLVED') {
      updateData.resolvedAt = new Date();
      updateData.resolutionNote = xss(resolutionNote || '');
    }
  }

  if (priority && priority !== ticket.priority) {
    historyEntries.push({ action: 'priority_changed', details: `Priority changed to ${priority}`, oldValue: ticket.priority, newValue: priority });
    updateData.priority = priority;
  }

  if (categoryId !== undefined && categoryId !== ticket.categoryId) {
    const cat = categoryId ? await prisma.category.findUnique({ where: { id: categoryId } }) : null;
    historyEntries.push({ action: 'category_changed', details: `Category set to ${cat?.name || 'None'}`, newValue: cat?.name });
    updateData.categoryId = categoryId || null;
  }

  let newAssignee = null;
  if (assigneeId !== undefined && assigneeId !== ticket.assigneeId) {
    if (assigneeId) {
      newAssignee = await prisma.user.findUnique({ where: { id: assigneeId } });
      if (!newAssignee) throw new AppError('Assignee not found', 404);
    }
    historyEntries.push({
      action: 'reassigned',
      details: `Reassigned to ${newAssignee?.name || 'Unassigned'}`,
      oldValue: ticket.assignee?.name,
      newValue: newAssignee?.name,
    });
    updateData.assigneeId = assigneeId || null;
  }

  const updatedTicket = await prisma.ticket.update({
    where: { id },
    data: updateData,
    include: {
      creator: { select: { id: true, name: true, email: true } },
      assignee: { select: { id: true, name: true, email: true } },
      category: true,
    },
  });

  const actorUser = await prisma.user.findUnique({ where: { id: userId } });
  for (const entry of historyEntries) {
    await prisma.ticketHistory.create({
      data: {
        ticketId: id,
        ...entry,
        actorName: actorUser?.name || 'Unknown',
        actorRole: role,
      },
    });
  }

  // Send emails for reassignment
  if (newAssignee && assigneeId) {
    await Promise.all([
      sendTicketReassigned(newAssignee.email, newAssignee.name, ticket.ticketNumber, ticket.title, ticket.creator.name),
      sendTicketAssignedToEmployee(ticket.creator.email, ticket.creator.name, ticket.ticketNumber, ticket.title, newAssignee.name),
    ]);
  }

  // Send resolution email
  if (status === 'RESOLVED') {
    await sendTicketResolved(ticket.creator.email, ticket.creator.name, ticket.ticketNumber, ticket.title, resolutionNote || 'Resolved');
  }

  await logAction(userId, 'TICKET_UPDATED', `Ticket ${ticket.ticketNumber} updated`, req);
  res.json(updatedTicket);
}

// ── ADD COMMENT ────────────────────────────────────────────────
export async function addComment(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { content, isInternal } = req.body;
  const { role, userId } = req.user!;

  if (!content?.trim()) throw new AppError('Comment content is required');

  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);

  // Employees can't post internal notes
  if (isInternal && role === 'EMPLOYEE') {
    throw new AppError('Employees cannot post internal notes', 403);
  }

  // Employees can only comment on own tickets
  if (role === 'EMPLOYEE' && ticket.creatorId !== userId) {
    throw new AppError('Forbidden', 403);
  }

  const comment = await prisma.comment.create({
    data: {
      content: xss(content.trim()),
      isInternal: isInternal && role !== 'EMPLOYEE' ? true : false,
      ticketId: id,
      authorId: userId,
    },
    include: { author: { select: { id: true, name: true, role: true } } },
  });

  res.status(201).json(comment);
}

// ── BULK ASSIGN ────────────────────────────────────────────────
export async function bulkAssign(req: AuthRequest, res: Response): Promise<void> {
  const { ticketIds, assigneeId } = req.body;
  if (!Array.isArray(ticketIds) || !assigneeId) {
    throw new AppError('ticketIds array and assigneeId required');
  }

  const agent = await prisma.user.findUnique({ where: { id: assigneeId } });
  if (!agent || agent.role === 'EMPLOYEE') throw new AppError('Invalid assignee', 400);

  await prisma.ticket.updateMany({
    where: { id: { in: ticketIds } },
    data: { assigneeId, status: 'IN_PROGRESS' },
  });

  await logAction(req.user!.userId, 'BULK_ASSIGN', `${ticketIds.length} tickets assigned to ${agent.name}`, req);
  res.json({ message: `${ticketIds.length} tickets assigned to ${agent.name}` });
}

// ── ML SUGGEST ─────────────────────────────────────────────────
export async function suggestCategory(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('Ticket not found', 404);

  const prediction = await predictCategory(ticket.title, ticket.description);
  if (!prediction) {
    throw new AppError('ML service unavailable', 503);
  }

  await prisma.ticket.update({
    where: { id },
    data: { mlCategory: prediction.category, mlConfidence: prediction.confidence, mlSuggested: true },
  });

  res.json(prediction);
}

// ── APPLY ML SUGGESTION ────────────────────────────────────────
export async function applySuggestion(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { categoryId } = req.body;

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: { creator: { select: { name: true, email: true } } },
  });
  if (!ticket) throw new AppError('Ticket not found', 404);

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) throw new AppError('Category not found', 404);

  const actorUser = await prisma.user.findUnique({ where: { id: req.user!.userId } });

  await prisma.ticket.update({ where: { id }, data: { categoryId } });
  await prisma.ticketHistory.create({
    data: {
      ticketId: id,
      action: 'category_ml_applied',
      details: `ML suggestion accepted: category set to "${category.name}"`,
      newValue: category.name,
      actorName: actorUser?.name || 'Agent',
      actorRole: req.user!.role,
    },
  });

  res.json({ message: `Category set to ${category.name}` });
}
