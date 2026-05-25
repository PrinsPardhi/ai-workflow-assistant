import { AIProvider, ProviderName } from './ai.types';
import { OpenAIProvider } from './openai.provider';
import { ClaudeProvider } from './claude.provider';
import { GeminiProvider } from './gemini.provider';
import { Message, ChatOptions } from './ai.types';
import { config } from '../config';

const providerPriority: ProviderName[] = ['openai', 'claude', 'gemini'];

export class ProviderFactory {
  private static instances: Map<ProviderName, AIProvider> = new Map();

  private static isProviderAvailable(name: ProviderName): boolean {
    switch (name) {
      case 'openai': return !!config.openai.apiKey;
      case 'claude': return !!config.anthropic.apiKey;
      case 'gemini': return !!config.gemini.apiKey;
      default: return false;
    }
  }

  static getProvider(name: ProviderName): AIProvider {
    const existing = this.instances.get(name);
    if (existing) return existing;

    let provider: AIProvider;
    switch (name) {
      case 'openai':
        provider = new OpenAIProvider();
        break;
      case 'claude':
        provider = new ClaudeProvider();
        break;
      case 'gemini':
        provider = new GeminiProvider();
        break;
      default:
        throw new Error(`Unknown provider: ${name}`);
    }
    this.instances.set(name, provider);
    return provider;
  }

  private static getAvailableProviders(preferred: ProviderName): ProviderName[] {
    return this.buildOrder(preferred).filter((name) => this.isProviderAvailable(name));
  }

  static async chatWithFallback(
    preferred: ProviderName,
    messages: Message[],
    options?: ChatOptions,
    onFallback?: (from: ProviderName, to: ProviderName) => void,
  ): Promise<{
    content: string;
    usage: { promptTokens: number; completionTokens: number; totalTokens: number };
    providerUsed: ProviderName;
  }> {
    const ordered = this.getAvailableProviders(preferred);

    for (let i = 0; i < ordered.length; i++) {
      const name = ordered[i];
      try {
        const provider = this.getProvider(name);
        const result = await provider.chat(messages, options);
        return { ...result, providerUsed: name };
      } catch (err) {
        const next = ordered[i + 1];
        if (next) {
          onFallback?.(name, next);
          continue;
        }
        throw err;
      }
    }

    throw new Error('No AI providers available. Please configure an API key.');
  }

  static async streamWithFallback(
    preferred: ProviderName,
    messages: Message[],
    onChunk: (chunk: string) => void,
    options?: ChatOptions,
    onFallback?: (from: ProviderName, to: ProviderName) => void,
  ): Promise<{
    usage: { promptTokens: number; completionTokens: number; totalTokens: number };
    providerUsed: ProviderName;
  }> {
    const ordered = this.getAvailableProviders(preferred);

    for (let i = 0; i < ordered.length; i++) {
      const name = ordered[i];
      try {
        const provider = this.getProvider(name);
        const result = await provider.stream(messages, onChunk, options);
        return { ...result, providerUsed: name };
      } catch (err) {
        const next = ordered[i + 1];
        if (next) {
          onFallback?.(name, next);
          continue;
        }
        throw err;
      }
    }

    throw new Error('No AI providers available. Please configure an API key.');
  }

  private static buildOrder(preferred: ProviderName): ProviderName[] {
    const idx = providerPriority.indexOf(preferred);
    if (idx === -1) return providerPriority;
    return [...providerPriority.slice(idx), ...providerPriority.slice(0, idx)];
  }
}
