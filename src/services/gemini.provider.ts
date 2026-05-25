import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIProvider, Message, ChatOptions } from './ai.types';
import { config } from '../config';

export class GeminiProvider implements AIProvider {
  private client: GoogleGenerativeAI;

  constructor() {
    this.client = new GoogleGenerativeAI(config.gemini.apiKey);
  }

  async chat(messages: Message[], options?: ChatOptions) {
    const model = this.client.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const history = this.buildHistory(messages);
    const systemMsg = options?.systemPrompt ? options.systemPrompt : undefined;

    const chat = model.startChat({
      history: history.history,
      systemInstruction: systemMsg,
      generationConfig: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens,
      },
    });

    const result = await chat.sendMessage(history.lastMessage);
    const response = result.response;
    const text = response.text();
    const usage = response.usageMetadata;

    return {
      content: text,
      usage: {
        promptTokens: usage?.promptTokenCount ?? 0,
        completionTokens: usage?.candidatesTokenCount ?? 0,
        totalTokens: usage?.totalTokenCount ?? 0,
      },
    };
  }

  async stream(
    messages: Message[],
    onChunk: (chunk: string) => void,
    options?: ChatOptions,
  ) {
    const model = this.client.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const history = this.buildHistory(messages);
    const systemMsg = options?.systemPrompt ? options.systemPrompt : undefined;

    const chat = model.startChat({
      history: history.history,
      systemInstruction: systemMsg,
      generationConfig: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens,
      },
    });

    const result = await chat.sendMessageStream(history.lastMessage);

    let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) onChunk(text);
    }

    const resp = await result.response;
    const meta = resp.usageMetadata;
    if (meta) {
      usage = {
        promptTokens: meta.promptTokenCount ?? 0,
        completionTokens: meta.candidatesTokenCount ?? 0,
        totalTokens: meta.totalTokenCount ?? 0,
      };
    }

    return { usage };
  }

  private buildHistory(messages: Message[]) {
    const history: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
    for (let i = 0; i < messages.length - 1; i++) {
      const m = messages[i];
      if (m.role === 'system') continue;
      history.push({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      });
    }
    const lastMessage = messages[messages.length - 1]?.content ?? '';
    return { history, lastMessage };
  }
}
