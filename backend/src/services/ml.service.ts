import axios from 'axios';
import { logger } from '../utils/logger';

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

export interface MLPrediction {
  category: string;
  confidence: number;
  suggested_agent?: string;
}

export interface MLTrainResult {
  accuracy: number;
  f1_score: number;
  samples: number;
  message: string;
}

export async function predictCategory(
  title: string,
  description: string
): Promise<MLPrediction | null> {
  try {
    const resp = await axios.post(
      `${ML_URL}/predict`,
      { title, description },
      { timeout: 10000 }
    );
    return resp.data as MLPrediction;
  } catch (err) {
    logger.error('[ML] Prediction failed:', (err as Error).message);
    return null;
  }
}

export async function retrainModel(csvData?: string): Promise<MLTrainResult | null> {
  try {
    const resp = await axios.post(
      `${ML_URL}/retrain`,
      csvData ? { csv_data: csvData } : {},
      { timeout: 120000 }
    );
    return resp.data as MLTrainResult;
  } catch (err) {
    logger.error('[ML] Retrain failed:', (err as Error).message);
    return null;
  }
}

export async function checkMLHealth(): Promise<boolean> {
  try {
    const resp = await axios.get(`${ML_URL}/health`, { timeout: 5000 });
    return resp.status === 200;
  } catch {
    return false;
  }
}

export async function getMLModelInfo(): Promise<Record<string, unknown> | null> {
  try {
    const resp = await axios.get(`${ML_URL}/model-info`, { timeout: 5000 });
    return resp.data;
  } catch {
    return null;
  }
}
