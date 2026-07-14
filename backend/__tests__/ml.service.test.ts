jest.mock('axios');
import axios from 'axios';
import { predictCategory, checkMLHealth, retrainModel } from '../src/services/ml.service';

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('ML service client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns a prediction when the ML service responds successfully', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: { category: 'Payroll', confidence: 0.92, all_scores: { Payroll: 0.92 } },
    });

    const result = await predictCategory('Missing pay', 'My salary was not credited');

    expect(result).not.toBeNull();
    expect(result?.category).toBe('Payroll');
    expect(result?.confidence).toBeCloseTo(0.92);
  });

  it('returns null when the ML service is unreachable (fallback)', async () => {
    mockedAxios.post.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const result = await predictCategory('Some title', 'Some description');

    expect(result).toBeNull();
  });

  it('checkMLHealth returns true on 200 response', async () => {
    mockedAxios.get.mockResolvedValueOnce({ status: 200, data: { status: 'ok' } });
    const healthy = await checkMLHealth();
    expect(healthy).toBe(true);
  });

  it('checkMLHealth returns false when request fails', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('timeout'));
    const healthy = await checkMLHealth();
    expect(healthy).toBe(false);
  });

  it('retrainModel returns null on failure', async () => {
    mockedAxios.post.mockRejectedValueOnce(new Error('service down'));
    const result = await retrainModel();
    expect(result).toBeNull();
  });

  it('retrainModel returns metrics on success', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: { accuracy: 0.88, f1_score: 0.85, samples: 100, message: 'ok', trained_at: '2026-01-01' },
    });
    const result = await retrainModel();
    expect(result?.accuracy).toBeCloseTo(0.88);
    expect(result?.samples).toBe(100);
  });
});
