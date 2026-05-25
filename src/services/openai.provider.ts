import OpenAI from 'openai';
import { AIProvider, Message, ChatOptions } from './ai.types';
import { config } from '../config';

export class OpenAIProvider implements AIProvider {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: config.openai.apiKey });
  }

  async chat(messages: Message[], options?: ChatOptions) {
    const response = await this.client.chat.completions.create({
      model: 'gpt-4o',
      messages: this.buildMessages(messages, options?.systemPrompt),
      max_tokens: options?.maxTokens,
      temperature: options?.temperature ?? 0.7,
    });

    const choice = response.choices[0];
    if (!choice?.message?.content) throw new Error('No response from OpenAI');

    return {
      content: choice.message.content,
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
    };
  }

  async stream(
    messages: Message[],
    onChunk: (chunk: string) => void,
    options?: ChatOptions,
  ) {
    const stream = await this.client.chat.completions.create({
      model: 'gpt-4o',
      messages: this.buildMessages(messages, options?.systemPrompt),
      max_tokens: options?.maxTokens,
      temperature: options?.temperature ?? 0.7,
      stream: true,
      stream_options: { include_usage: true },
    });

    let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) onChunk(delta);

      if (chunk.usage) {
        usage = {
          promptTokens: chunk.usage.prompt_tokens ?? 0,
          completionTokens: chunk.usage.completion_tokens ?? 0,
          totalTokens: chunk.usage.total_tokens ?? 0,
        };
      }
    }

    return { usage };
  }

  private buildMessages(messages: Message[], systemPrompt?: string) {
    const msgs: OpenAI.Chat.ChatCompletionMessageParam[] = [];
    if (systemPrompt) {
      msgs.push({ role: 'system', content: systemPrompt });
    }
    for (const m of messages) {
      msgs.push({ role: m.role, content: m.content });
    }
    return msgs;
  }
}
