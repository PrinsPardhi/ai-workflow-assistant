import { Request, Response, NextFunction } from 'express';
import { TokenUsage } from '../models/TokenUsage';
import { config } from '../config';
import { AuthRequest } from './auth';

export async function tokenTracker(req: AuthRequest, res: Response, next: NextFunction) {
  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);

  res.json = function (body: unknown) {
    recordUsage(req, body).catch(() => {});
    return originalJson(body);
  } as typeof res.json;

  res.send = function (body: unknown) {
    if (typeof body === 'object' && body !== null) {
      recordUsage(req, body).catch(() => {});
    }
    return originalSend(body);
  } as typeof res.send;

  next();
}

export async function checkDailyTokenLimit(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.userId) {
    next();
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const agg = await TokenUsage.aggregate([
    { $match: { userId: req.userId, createdAt: { $gte: today } } },
    { $group: { _id: null, total: { $sum: '$totalTokens' } } },
  ]);

  const dailyTotal = agg[0]?.total ?? 0;

  if (dailyTotal >= config.tokenLimits.dailyTokensPerUser) {
    res.status(429).json({ error: 'Daily token limit reached' });
    return;
  }

  next();
}

async function recordUsage(req: AuthRequest, body: unknown) {
  if (!req.userId) return;

  const data = body as Record<string, unknown>;
  if (data?.usage && typeof data.usage === 'object') {
    const usage = data.usage as Record<string, number>;
    const provider = (data.providerUsed as string) || 'unknown';

    await TokenUsage.create({
      userId: req.userId,
      provider,
      promptTokens: usage.promptTokens ?? 0,
      completionTokens: usage.completionTokens ?? 0,
      totalTokens: usage.totalTokens ?? 0,
    });
  }
}
