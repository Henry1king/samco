/** health.controller.ts - Answers "is the server alive?" and "can it reach the database?". */
import { Request, Response } from 'express';
import { checkDatabaseConnection } from '../../config/database';

export function getHealth(_req: Request, res: Response): void {
  res.json({
    success: true,
    data: {
      status: 'ok',
      service: 'SAMCOS Backend API',
      time: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    },
  });
}

export async function getDatabaseHealth(_req: Request, res: Response): Promise<void> {
  const connected = await checkDatabaseConnection();
  res.status(connected ? 200 : 503).json({
    success: connected,
    data: { database: connected ? 'connected' : 'unreachable' },
  });
}
