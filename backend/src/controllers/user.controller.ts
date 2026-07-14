import { Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { logAction } from '../services/log.service';

export async function getUsers(req: AuthRequest, res: Response): Promise<void> {
  const { role, search, page = '1', limit = '20' } = req.query as Record<string, string>;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const where: Record<string, unknown> = {};
  if (role) where.role = role;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: parseInt(limit),
      select: {
        id: true, email: true, name: true, role: true, isActive: true, createdAt: true,
        _count: { select: { ticketsAssigned: true, ticketsCreated: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  res.json({ users, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
}

export async function getAgents(_req: AuthRequest, res: Response): Promise<void> {
  const agents = await prisma.user.findMany({
    where: { role: 'HR_AGENT', isActive: true },
    select: {
      id: true, name: true, email: true,
      _count: { select: { ticketsAssigned: { where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } } } },
    },
    orderBy: { name: 'asc' },
  });
  res.json(agents);
}

export async function createUser(req: AuthRequest, res: Response): Promise<void> {
  const { email, name, password, role } = req.body;

  if (!email || !name || !password) {
    throw new AppError('Email, name, and password are required');
  }
  if (password.length < 8) throw new AppError('Password must be at least 8 characters');

  const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (exists) throw new AppError('Email already registered', 409);

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { email: email.toLowerCase(), name, password: hashed, role: role || 'EMPLOYEE' },
    select: { id: true, email: true, name: true, role: true, isActive: true, createdAt: true },
  });

  await logAction(req.user!.userId, 'USER_CREATED', `User ${email} created with role ${role}`, req);
  res.status(201).json(user);
}

export async function updateUser(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { name, role, isActive, password } = req.body;

  // Admin can't deactivate themselves
  if (id === req.user!.userId && isActive === false) {
    throw new AppError('Cannot deactivate your own account');
  }

  const updateData: Record<string, unknown> = {};
  if (name) updateData.name = name;
  if (role) updateData.role = role;
  if (isActive !== undefined) updateData.isActive = isActive;
  if (password) {
    if (password.length < 8) throw new AppError('Password must be at least 8 characters');
    updateData.password = await bcrypt.hash(password, 12);
  }

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });

  await logAction(req.user!.userId, 'USER_UPDATED', `User ${user.email} updated`, req);
  res.json(user);
}

export async function deleteUser(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  if (id === req.user!.userId) throw new AppError('Cannot delete your own account');

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError('User not found', 404);

  // Soft delete
  await prisma.user.update({ where: { id }, data: { isActive: false } });
  await logAction(req.user!.userId, 'USER_DELETED', `User ${user.email} deactivated`, req);
  res.json({ message: 'User deactivated' });
}
