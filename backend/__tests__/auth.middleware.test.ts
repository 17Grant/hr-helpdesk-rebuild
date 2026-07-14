import { Response, NextFunction } from 'express';
import { authenticate, authorize, AuthRequest } from '../src/middleware/auth.middleware';
import { generateAccessToken } from '../src/utils/jwt';

process.env.JWT_SECRET = 'test_secret_key_for_testing_purposes_only';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_testing_only';

function mockRes() {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as Response;
}

describe('authenticate middleware', () => {
  it('rejects requests without a token', () => {
    const req = { headers: {} } as AuthRequest;
    const res = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects requests with an invalid token', () => {
    const req = { headers: { authorization: 'Bearer invalid.token.here' } } as AuthRequest;
    const res = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows requests with a valid token and attaches user', () => {
    const token = generateAccessToken({ userId: 'u1', email: 'a@b.com', role: 'EMPLOYEE' });
    const req = { headers: { authorization: `Bearer ${token}` } } as AuthRequest;
    const res = mockRes();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user?.userId).toBe('u1');
    expect(req.user?.role).toBe('EMPLOYEE');
  });
});

describe('authorize middleware (RBAC)', () => {
  it('blocks users without the required role', () => {
    const req = { user: { userId: 'u1', email: 'a@b.com', role: 'EMPLOYEE' } } as AuthRequest;
    const res = mockRes();
    const next = jest.fn();

    authorize('ADMIN', 'HR_AGENT')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows users with the required role', () => {
    const req = { user: { userId: 'u1', email: 'a@b.com', role: 'ADMIN' } } as AuthRequest;
    const res = mockRes();
    const next = jest.fn();

    authorize('ADMIN', 'HR_AGENT')(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('rejects unauthenticated requests', () => {
    const req = {} as AuthRequest;
    const res = mockRes();
    const next = jest.fn();

    authorize('ADMIN')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
