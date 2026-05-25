import { Message } from './ai.types';
import { ProviderFactory } from './provider.factory';

export function buildSystemPrompt(role: string, context: string): string {
  return [
    `You are an expert AI assistant specialized in ${role}.`,
    '',
    'Guidelines:',
    '- Provide accurate, concise, and helpful responses.',
    '- If you do not know the answer, say so honestly.',
    '- Do not make up information.',
    '',
    `Context: ${context}`,
    '',
    'Always respond in a clear and professional manner.',
  ].join('\n');
}

export async function extractJSON(userMessage: string): Promise<object> {
  const prompt: Message[] = [
    {
      role: 'user',
      content: `${userMessage}\n\nRespond ONLY with valid JSON. No markdown, no explanation.`,
    },
  ];

  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const provider = ProviderFactory.getProvider('gemini');
      const result = await provider.chat(prompt, {
        temperature: 0.1,
        maxTokens: 2000,
      });

      const cleaned = result.content
        .replace(/```json\s*/gi, '')
        .replace(/```\s*/g, '')
        .trim();

      return JSON.parse(cleaned);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError;
}

export async function summarize(text: string, maxWords: number): Promise<string> {
  const prompt: Message[] = [
    {
      role: 'user',
      content: `Summarize the following text in ${maxWords} words or fewer:\n\n${text}`,
    },
  ];

  const provider = ProviderFactory.getProvider('gemini');
  const result = await provider.chat(prompt, { temperature: 0.3, maxTokens: 2000 });
  return result.content;
}
