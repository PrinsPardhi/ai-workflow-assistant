import Anthropic from '@anthropic-ai/sdk';
import { AIProvider, Message, ChatOptions } from './ai.types';
import { config } from '../config';

export class ClaudeProvider implements AIProvider {
  private client: Anthropic;

  constructor() {
    this.client = new Anthropic({ apiKey: config.anthropic.apiKey });
  }

  async chat(messages: Message[], options?: ChatOptions) {
    const response = await this.client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: options?.maxTokens ?? 4096,
      system: options?.systemPrompt,
      messages: this.buildMessages(messages),
      temperature: options?.temperature ?? 0.7,
    });

    const content = response.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as Anthropic.TextBlock).text)
      .join('');

    return {
      content,
      usage: {
        promptTokens: response.usage?.input_tokens ?? 0,
        completionTokens: response.usage?.output_tokens ?? 0,
        totalTokens: (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0),
      },
    };
  }

  async stream(
    messages: Message[],
    onChunk: (chunk: string) => void,
    options?: ChatOptions,
  ) {
    const stream = await this.client.messages.stream({
      model: 'claude-sonnet-4-20250514',
      max_tokens: options?.maxTokens ?? 4096,
      system: options?.systemPrompt,
      messages: this.buildMessages(messages),
      temperature: options?.temperature ?? 0.7,
    });

    let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
        onChunk(event.delta.text);
      }
    }

    const finalMsg = await stream.finalMessage();
    usage = {
      promptTokens: finalMsg.usage?.input_tokens ?? 0,
      completionTokens: finalMsg.usage?.output_tokens ?? 0,
      totalTokens: (finalMsg.usage?.input_tokens ?? 0) + (finalMsg.usage?.output_tokens ?? 0),
    };

    return { usage };
  }

  private buildMessages(messages: Message[]): Anthropic.MessageParam[] {
    return messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
  }
}
