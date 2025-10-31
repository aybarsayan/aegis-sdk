/**
 * @fileoverview AI Provider abstraction layer for Aegis SDK
 * Supports multiple AI providers (OpenAI, Anthropic, Gemini)
 */

export interface AIProviderConfig {
  provider: 'openai' | 'anthropic' | 'gemini';
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIPromptRequest {
  prompt: string;
  systemPrompt?: string;
  context?: Record<string, any>;
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  provider: string;
}

/**
 * Abstract base class for AI providers
 */
export abstract class AIProvider {
  protected config: AIProviderConfig;

  constructor(config: AIProviderConfig) {
    this.config = config;
  }

  /**
   * Generate a completion from the AI model
   * @param request - The prompt request
   * @returns The AI response
   */
  abstract generate(request: AIPromptRequest): Promise<AIResponse>;

  /**
   * Validate the provider configuration
   */
  protected validateConfig(): void {
    if (!this.config.apiKey) {
      throw new Error('API key is required');
    }
  }
}

/**
 * OpenAI provider implementation
 */
export class OpenAIProvider extends AIProvider {
  private readonly baseURL = 'https://api.openai.com/v1';

  async generate(request: AIPromptRequest): Promise<AIResponse> {
    this.validateConfig();

    const model = this.config.model || 'gpt-4-turbo-preview';
    const messages = [];

    if (request.systemPrompt) {
      messages.push({
        role: 'system',
        content: request.systemPrompt,
      });
    }

    messages.push({
      role: 'user',
      content: request.prompt,
    });

    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: this.config.temperature || 0.7,
        max_tokens: this.config.maxTokens || 1000,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      content: data.choices[0].message.content,
      usage: {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
      },
      model: data.model,
      provider: 'openai',
    };
  }
}

/**
 * Anthropic (Claude) provider implementation
 */
export class AnthropicProvider extends AIProvider {
  private readonly baseURL = 'https://api.anthropic.com/v1';

  async generate(request: AIPromptRequest): Promise<AIResponse> {
    this.validateConfig();

    const model = this.config.model || 'claude-3-sonnet-20240229';

    const response = await fetch(`${this.baseURL}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: this.config.maxTokens || 1000,
        temperature: this.config.temperature || 0.7,
        system: request.systemPrompt,
        messages: [
          {
            role: 'user',
            content: request.prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      content: data.content[0].text,
      usage: {
        promptTokens: data.usage.input_tokens,
        completionTokens: data.usage.output_tokens,
        totalTokens: data.usage.input_tokens + data.usage.output_tokens,
      },
      model: data.model,
      provider: 'anthropic',
    };
  }
}

/**
 * Google Gemini provider implementation
 */
export class GeminiProvider extends AIProvider {
  private readonly baseURL = 'https://generativelanguage.googleapis.com/v1';

  async generate(request: AIPromptRequest): Promise<AIResponse> {
    this.validateConfig();

    const model = this.config.model || 'gemini-pro';

    const response = await fetch(
      `${this.baseURL}/models/${model}:generateContent?key=${this.config.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: request.prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: this.config.temperature || 0.7,
            maxOutputTokens: this.config.maxTokens || 1000,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      content: data.candidates[0].content.parts[0].text,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount || 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: data.usageMetadata?.totalTokenCount || 0,
      },
      model,
      provider: 'gemini',
    };
  }
}

/**
 * Factory function to create an AI provider instance
 * @param config - Provider configuration
 * @returns An AI provider instance
 */
export function createAIProvider(config: AIProviderConfig): AIProvider {
  switch (config.provider) {
    case 'openai':
      return new OpenAIProvider(config);
    case 'anthropic':
      return new AnthropicProvider(config);
    case 'gemini':
      return new GeminiProvider(config);
    default:
      throw new Error(`Unsupported AI provider: ${config.provider}`);
  }
}
