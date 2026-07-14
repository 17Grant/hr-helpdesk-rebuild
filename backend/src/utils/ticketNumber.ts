import prisma from './prisma';

export async function generateTicketNumber(): Promise<string> {
  const count = await prisma.ticket.count();
  const num = String(count + 1).padStart(4, '0');
  return `TKT-${num}`;
}

export function generateUniqueFileName(originalName: string): string {
  const ext = originalName.split('.').pop();
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${timestamp}-${random}.${ext}`;
}
