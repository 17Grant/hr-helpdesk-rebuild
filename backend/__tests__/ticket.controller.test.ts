process.env.JWT_SECRET = 'test_secret_key_for_testing_purposes_only';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_testing_only';
process.env.ML_CONFIDENCE_THRESHOLD = '0.6';

import { Response } from 'express';
import { AuthRequest } from '../src/middleware/auth.middleware';

// ── Mock Prisma ───────────────────────────────────────────────
const mockTicketCreate = jest.fn();
const mockTicketCount = jest.fn().mockResolvedValue(3);
const mockHistoryCreate = jest.fn();
const mockTicketFindMany = jest.fn();
const mockTicketCountQuery = jest.fn();

jest.mock('../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    ticket: {
      create: (...args: unknown[]) => mockTicketCreate(...args),
      count: (...args: unknown[]) => mockTicketCount(...args),
      findMany: (...args: unknown[]) => mockTicketFindMany(...args),
    },
    ticketHistory: {
      create: (...args: unknown[]) => mockHistoryCreate(...args),
    },
    systemLog: {
      create: jest.fn(),
    },
  },
}));

// ── Mock ML + email services so no real network calls happen ──
jest.mock('../src/services/ml.service', () => ({
  predictCategory: jest.fn().mockResolvedValue(null),
}));
jest.mock('../src/services/email.service', () => ({
  sendTicketAssignedToAgent: jest.fn(),
  sendTicketAssignedToEmployee: jest.fn(),
  sendTicketResolved: jest.fn(),
  sendTicketReassigned: jest.fn(),
  sendMLFailureAlert: jest.fn(),
}));
jest.mock('../src/services/log.service', () => ({
  logAction: jest.fn(),
}));

import { createTicket, getTickets } from '../src/controllers/ticket.controller';
import { AppError } from '../src/middleware/error.middleware';

function mockRes() {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as Response;
}

describe('Ticket controller – createTicket', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws AppError when title is missing', async () => {
    const req = {
      body: { description: 'desc only' },
      files: [],
      user: { userId: 'u1', email: 'a@b.com', role: 'EMPLOYEE' },
    } as unknown as AuthRequest;
    const res = mockRes();

    await expect(createTicket(req, res)).rejects.toThrow(AppError);
  });

  it('creates a ticket and logs a "created" history entry', async () => {
    mockTicketCreate.mockResolvedValueOnce({
      id: 'ticket-1',
      ticketNumber: 'TKT-0004',
      title: 'Missing pay',
      description: 'My salary is missing',
      creator: { id: 'u1', name: 'Alice', email: 'alice@company.com' },
    });

    const req = {
      body: { title: 'Missing pay', description: 'My salary is missing', priority: 'HIGH' },
      files: [],
      user: { userId: 'u1', email: 'alice@company.com', role: 'EMPLOYEE' },
    } as unknown as AuthRequest;
    const res = mockRes();

    await createTicket(req, res);

    expect(mockTicketCreate).toHaveBeenCalledTimes(1);
    expect(mockHistoryCreate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ action: 'created', ticketId: 'ticket-1' }),
    }));
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ticketNumber: 'TKT-0004' }));
  });
});

describe('Ticket controller – getTickets (role-based access)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('filters tickets by creatorId for EMPLOYEE role', async () => {
    mockTicketFindMany.mockResolvedValueOnce([]);
    mockTicketCount.mockResolvedValueOnce(0);

    const req = {
      query: {},
      user: { userId: 'emp-1', email: 'e@b.com', role: 'EMPLOYEE' },
    } as unknown as AuthRequest;
    const res = mockRes();

    await getTickets(req, res);

    const callArgs = mockTicketFindMany.mock.calls[0][0];
    expect(callArgs.where.creatorId).toBe('emp-1');
  });

  it('filters tickets by assigneeId for HR_AGENT role', async () => {
    mockTicketFindMany.mockResolvedValueOnce([]);
    mockTicketCount.mockResolvedValueOnce(0);

    const req = {
      query: {},
      user: { userId: 'agent-1', email: 'a@b.com', role: 'HR_AGENT' },
    } as unknown as AuthRequest;
    const res = mockRes();

    await getTickets(req, res);

    const callArgs = mockTicketFindMany.mock.calls[0][0];
    expect(callArgs.where.assigneeId).toBe('agent-1');
  });

  it('does not restrict by creator/assignee for ADMIN role', async () => {
    mockTicketFindMany.mockResolvedValueOnce([]);
    mockTicketCount.mockResolvedValueOnce(0);

    const req = {
      query: {},
      user: { userId: 'admin-1', email: 'admin@b.com', role: 'ADMIN' },
    } as unknown as AuthRequest;
    const res = mockRes();

    await getTickets(req, res);

    const callArgs = mockTicketFindMany.mock.calls[0][0];
    expect(callArgs.where.creatorId).toBeUndefined();
    expect(callArgs.where.assigneeId).toBeUndefined();
  });
});
