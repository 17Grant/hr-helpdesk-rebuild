import prisma from '../utils/prisma';
import { Request } from 'express';

export async function logAction(
  userId: string | null,
  action: string,
  details: string,
  req?: Request
): Promise<void> {
  try {
    await prisma.systemLog.create({
      data: {
        userId: userId || undefined,
        action,
        details,
        ipAddress: req?.ip || req?.socket?.remoteAddress,
        userAgent: req?.headers['user-agent'],
      },
    });
  } catch {
    // Non-critical – don't throw
  }
}
