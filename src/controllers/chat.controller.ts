import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { ProviderFactory } from '../services/provider.factory';
import { TokenUsage } from '../models/TokenUsage';
import { ProviderName, Message } from '../services/ai.types';

export async function chatHandler(req: AuthRequest, res: Response) {
  try {
    const { messages, provider, systemPrompt } = req.body as {
      messages: Message[];
      provider: ProviderName;
      systemPrompt?: string;
    };

    if (!messages?.length) {
      res.status(400).json({ error: 'Messages are required' });
      return;
    }

    const result = await ProviderFactory.chatWithFallback(
      provider || 'gemini',
      messages,
      { systemPrompt },
      (from, to) => console.log(`Fallback: ${from} -> ${to}`),
    );

    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Chat request failed';
    res.status(500).json({ error: message });
  }
}

export async function chatStreamHandler(req: AuthRequest, res: Response) {
  try {
    const { messages, provider, systemPrompt } = req.body as {
      messages: Message[];
      provider: ProviderName;
      systemPrompt?: string;
    };

    if (!messages?.length) {
      res.status(400).json({ error: 'Messages are required' });
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });

    const result = await ProviderFactory.streamWithFallback(
      provider || 'gemini',
      messages,
      (chunk) => {
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      },
      { systemPrompt },
      (from, to) => {
        res.write(
          `data: ${JSON.stringify({ fallback: true, from, to })}\n\n`,
        );
      },
    );

    res.write(`data: ${JSON.stringify({ usage: result.usage, providerUsed: result.providerUsed })}\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Stream failed';
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      res.status(500).json({ error: message });
    }
  }
}

export async function usageHandler(req: AuthRequest, res: Response) {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const records = await TokenUsage.find(
      { userId: req.userId, createdAt: { $gte: sevenDaysAgo } },
      { provider: 1, totalTokens: 1, createdAt: 1, _id: 0 },
    ).sort({ createdAt: 1 });

    res.json(records);
  } catch {
    res.status(500).json({ error: 'Failed to fetch usage' });
  }
}
