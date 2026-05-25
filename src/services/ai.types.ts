export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatOptions {
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AIProvider {
  chat(messages: Message[], options?: ChatOptions): Promise<{
    content: string;
    usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  }>;
  stream(
    messages: Message[],
    onChunk: (chunk: string) => void,
    options?: ChatOptions,
  ): Promise<{
    usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  }>;
}

export type ProviderName = 'openai' | 'claude' | 'gemini';
