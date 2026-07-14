import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { retrainModel, checkMLHealth, getMLModelInfo } from '../services/ml.service';
import { sendTestEmail } from '../services/email.service';
import { logAction } from '../services/log.service';

// ── CATEGORIES ────────────────────────────────────────────────
export async function getCategories(_req: Request, res: Response): Promise<void> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
  res.json(categories);
}

export async function createCategory(req: AuthRequest, res: Response): Promise<void> {
  const { name, description } = req.body;
  if (!name?.trim()) throw new AppError('Category name is required');

  const cat = await prisma.category.create({ data: { name: name.trim(), description } });
  await logAction(req.user!.userId, 'CATEGORY_CREATED', `Category "${name}" created`, req);
  res.status(201).json(cat);
}

export async function updateCategory(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { name, description, isActive } = req.body;
  const cat = await prisma.category.update({
    where: { id },
    data: { ...(name && { name }), ...(description !== undefined && { description }), ...(isActive !== undefined && { isActive }) },
  });
  res.json(cat);
}

export async function deleteCategory(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const inUse = await prisma.ticket.count({ where: { categoryId: id } });
  if (inUse > 0) {
    // Soft delete
    await prisma.category.update({ where: { id }, data: { isActive: false } });
  } else {
    await prisma.category.delete({ where: { id } });
  }
  res.json({ message: 'Category removed' });
}

// ── ANALYTICS ─────────────────────────────────────────────────
export async function getDashboardStats(_req: AuthRequest, res: Response): Promise<void> {
  const [total, open, inProgress, resolved, closed, uncategorized] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.count({ where: { status: 'OPEN' } }),
    prisma.ticket.count({ where: { status: 'IN_PROGRESS' } }),
    prisma.ticket.count({ where: { status: 'RESOLVED' } }),
    prisma.ticket.count({ where: { status: 'CLOSED' } }),
    prisma.ticket.count({ where: { categoryId: null } }),
  ]);

  // Tickets per day (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const dailyTickets = await prisma.$queryRaw<{ date: string; count: bigint }[]>`
  SELECT DATE("createdAt")::text as date, COUNT(*)::int as count
  FROM "tickets"
  WHERE "createdAt" >= ${thirtyDaysAgo}
  GROUP BY DATE("createdAt")
  ORDER BY date ASC
`;

  // By category
  const byCategory = await prisma.ticket.groupBy({
    by: ['categoryId'],
    _count: true,
    where: { categoryId: { not: null } },
  });
  const categoryIds = byCategory.map((b: any) => b.categoryId!);
  const categoryNames = await prisma.category.findMany({ where: { id: { in: categoryIds } } });
  const byCategoryNamed = byCategory.map((b: any) => ({
    category: categoryNames.find((c: any) => c.id === b.categoryId)?.name || 'Unknown',
    count: b._count,
  }));

  // Average resolution time (hours)
  const resolved30Days = await prisma.ticket.findMany({
    where: { status: 'RESOLVED', resolvedAt: { not: null, gte: thirtyDaysAgo } },
    select: { createdAt: true, resolvedAt: true },
  });
  let avgResolutionHours = 0;
  if (resolved30Days.length > 0) {
    const total = resolved30Days.reduce((sum: number, t: any) => {
      const diff = (t.resolvedAt!.getTime() - t.createdAt.getTime()) / (1000 * 60 * 60);
      return sum + diff;
    }, 0);
    avgResolutionHours = Math.round(total / resolved30Days.length);
  }

  // Agent workload
  const agentWorkload = await prisma.user.findMany({
    where: { role: 'HR_AGENT', isActive: true },
    select: {
      name: true,
      _count: {
        select: {
          ticketsAssigned: { where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } },
        },
      },
    },
  });

  res.json({
    summary: { total, open, inProgress, resolved, closed, uncategorized },
    dailyTickets: dailyTickets.map((d: any) => ({ date: d.date, count: Number(d.count) })),
    byCategory: byCategoryNamed,
    avgResolutionHours,
    agentWorkload: agentWorkload.map((a: any) => ({ name: a.name, tickets: a._count.ticketsAssigned })),
  });
}

export async function getSystemLogs(req: AuthRequest, res: Response): Promise<void> {
  const { page = '1', limit = '50', action } = req.query as Record<string, string>;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where: Record<string, unknown> = {};
  if (action) where.action = { contains: action, mode: 'insensitive' };

  const [logs, total] = await Promise.all([
    prisma.systemLog.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.systemLog.count({ where }),
  ]);

  res.json({ logs, pagination: { page: parseInt(page), total } });
}

// ── APP SETTINGS ──────────────────────────────────────────────
export async function getSettings(_req: AuthRequest, res: Response): Promise<void> {
  const settings = await prisma.appSettings.findUnique({ where: { id: 'singleton' } });
  // Don't send SMTP password to frontend
  const safe = { ...settings, smtpPass: settings?.smtpPass ? '••••••••' : '' };
  res.json(safe);
}

export async function updateSettings(req: AuthRequest, res: Response): Promise<void> {
  const { mlConfidenceThreshold, smtpHost, smtpPort, smtpUser, smtpPass, emailFrom, maxFileSizeMb } = req.body;

  const data: Record<string, unknown> = {};
  if (mlConfidenceThreshold !== undefined) data.mlConfidenceThreshold = parseFloat(mlConfidenceThreshold);
  if (smtpHost) data.smtpHost = smtpHost;
  if (smtpPort) data.smtpPort = parseInt(smtpPort);
  if (smtpUser) data.smtpUser = smtpUser;
  if (smtpPass && smtpPass !== '••••••••') data.smtpPass = smtpPass;
  if (emailFrom) data.emailFrom = emailFrom;
  if (maxFileSizeMb) data.maxFileSizeMb = parseInt(maxFileSizeMb);

  const settings = await prisma.appSettings.upsert({
    where: { id: 'singleton' },
    update: data,
    create: { id: 'singleton', ...data } as any,
  });

  await logAction(req.user!.userId, 'SETTINGS_UPDATED', 'App settings updated', req);
  res.json({ ...settings, smtpPass: '••••••••' });
}

export async function testEmail(req: AuthRequest, res: Response): Promise<void> {
  const { email } = req.body;
  if (!email) throw new AppError('Email address required');
  await sendTestEmail(email);
  res.json({ message: `Test email sent to ${email}` });
}

// ── ML ENDPOINTS ──────────────────────────────────────────────
export async function triggerRetrain(req: AuthRequest, res: Response): Promise<void> {
  const { csvData } = req.body;
  const result = await retrainModel(csvData);
  if (!result) throw new AppError('ML service unavailable or retraining failed', 503);

  await logAction(req.user!.userId, 'ML_RETRAIN', `Model retrained: accuracy ${result.accuracy}`, req);
  res.json(result);
}

export async function getMLStatus(_req: AuthRequest, res: Response): Promise<void> {
  const healthy = await checkMLHealth();
  const info = healthy ? await getMLModelInfo() : null;
  res.json({ healthy, info });
}
