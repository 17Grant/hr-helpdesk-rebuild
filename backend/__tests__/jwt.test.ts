process.env.JWT_SECRET = 'test_secret_key_for_testing_purposes_only';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_for_testing_only';
process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

import {
  generateAccessToken, generateRefreshToken,
  verifyAccessToken, verifyRefreshToken, getRefreshTokenExpiry,
} from '../src/utils/jwt';

describe('JWT utilities', () => {
  const payload = { userId: 'u1', email: 'test@example.com', role: 'EMPLOYEE' };

  it('generates and verifies an access token', () => {
    const token = generateAccessToken(payload);
    const decoded = verifyAccessToken(token);
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.role).toBe(payload.role);
  });

  it('generates and verifies a refresh token', () => {
    const token = generateRefreshToken(payload);
    const decoded = verifyRefreshToken(token);
    expect(decoded.email).toBe(payload.email);
  });

  it('rejects an access token verified with the refresh secret', () => {
    const token = generateAccessToken(payload);
    expect(() => verifyRefreshToken(token)).toThrow();
  });

  it('computes a future refresh token expiry date', () => {
    const expiry = getRefreshTokenExpiry();
    expect(expiry.getTime()).toBeGreaterThan(Date.now());
  });
});
