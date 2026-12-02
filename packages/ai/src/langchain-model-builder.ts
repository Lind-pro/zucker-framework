import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { OpenAIEmbeddings } from '@langchain/openai';
import { isOfficialOpenAIChatEndpoint, normalizeOpenAIChatParameters } from './openai-chat-parameters';
import { createPlatformFetch, type AIAuthScheme, type AIErrorFormat, type PlatformTransportOptions } from './platform-transport';

/**
 * Wire formats a chat route can speak. `openai-compatible` is Chat Completions;
 * `openai-responses` is the OpenAI Responses API (also used by some aggregators).
 */
export type LangChainChatProtocol = 'anthropic' | 'openai-compatible' | 'openai-responses';

export interface LangChainProviderDefaults {
  protocol: 'anthropic' | 'openai-compatible';
  baseURL?: string;
  structuredOutputMethod: 'functionCalling' | 'jsonMode';
  /**
   * True for providers without a known endpoint. Callers must supply a Base URL: an
   * OpenAI-compatible client without one targets api.openai.com and would send this
   * provider's key there.
   */
  requiresBaseURL?: boolean;
}

const OFFICIAL_OPENAI_PROVIDERS = new Set(['openai']);

let warnedMissingProvider = false;

function assertEndpointForProvider(provider: string | undefined, baseURL: string | undefined): void {
  if (baseURL?.trim()) return;
  if (!provider) {
    // Opt-in in 1.0.20: without `provider` the key's owner is unknown, so a key for another
    // provider would be sent to api.openai.com. Warn once; `provider` becomes required later.
    if (!warnedMissingProvider) {
      warnedMissingProvider = true;
      console.warn(
        '[@zucker-framework/ai] An OpenAI-compatible LangChain model was created without baseURL and without ' +
          '`provider`; it targets api.openai.com. Pass `provider` so a non-OpenAI key is refused instead. ' +
          '`provider` will be required in the next minor version.',
      );
    }
    return;
  }
  if (OFFICIAL_OPENAI_PROVIDERS.has(provider.toLowerCase())) return;
  throw new Error(
    `Provider '${provider}' requires an explicit baseURL; refusing to default to api.openai.com`,
  );
}

/** Protocol defaults only; applications still select models, routes and endpoint overrides. */
export function getLangChainProviderDefaults(provider: string): LangChainProviderDefaults {
  switch (provider.toLowerCase()) {
    case 'claude':
    case 'anthropic':
      return { protocol: 'anthropic', structuredOutputMethod: 'functionCalling' };
    case 'openai':
      return {
        protocol: 'openai-compatible',
        baseURL: 'https://api.openai.com/v1',
        structuredOutputMethod: 'jsonMode',
      };
    case 'deepseek':
      return {
        protocol: 'openai-compatible',
        baseURL: 'https://api.deepseek.com/v1',
        structuredOutputMethod: 'jsonMode',
      };
    case 'gemini':
      return {
        protocol: 'openai-compatible',
        // Explicit compatibility endpoint, not the native Gemini API.
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
        structuredOutputMethod: 'jsonMode',
      };
    default:
      return { protocol: 'openai-compatible', structuredOutputMethod: 'jsonMode', requiresBaseURL: true };
  }
}

export interface LangChainChatModelOptions {
  protocol: LangChainChatProtocol;
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens: number;
  streaming?: boolean;
  /** Explicit caller policy; this builder adds no retry policy of its own. */
  maxRetries: number;
  baseURL?: string;
  timeoutMs?: number;
  proxyUrl?: string;
  thinking?: { enabled: boolean; reasoningEffort?: string; budgetTokens?: number };
  /** SDK v7 uses fetch, not the removed httpAgent option. */
  fetch?: typeof fetch;
  /**
   * Configured provider name. When set, an OpenAI-compatible model for any provider other
   * than `openai` must have `baseURL`, so its key is never sent to the OpenAI endpoint.
   */
  provider?: string;
  /** How the key is sent; `bearer` replaces Anthropic's `x-api-key` with `Authorization: Bearer`. Default `default`. */
  authScheme?: AIAuthScheme;
  /** How the platform reports failures. Default `http`. */
  errorFormat?: AIErrorFormat;
  /** See {@link PlatformTransportOptions.explicitStream}. */
  explicitStream?: boolean;
}

function validateTransport(options: { proxyUrl?: string; fetch?: typeof fetch }): void {
  if (options.proxyUrl && !options.fetch) throw new Error('proxyUrl requires an explicit proxy-aware fetch transport');
}

function openAIChatFetch(transport: typeof fetch = globalThis.fetch): typeof fetch {
  return (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    if (!isOfficialOpenAIChatEndpoint(url) || typeof init?.body !== 'string') return transport(input, init);

    // Use the public SDK transport boundary: LangChain's model-name allowlist
    // also governs its cloned completion clients and misses newer OpenAI models.
    const body: unknown = JSON.parse(init.body);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return transport(input, init);
    const params = body as Record<string, unknown>;
    normalizeOpenAIChatParameters(params);
    return transport(input, { ...init, body: JSON.stringify(params) });
  };
}

/** SDK construction only: no model discovery, database, default route or prompts. */
export async function createLangChainChatModel(
  options: LangChainChatModelOptions,
): Promise<BaseChatModel> {
  validateTransport(options);
  if (options.protocol !== 'anthropic') assertEndpointForProvider(options.provider, options.baseURL);
  const platformFetch = (transport?: typeof fetch) =>
    createPlatformFetch({ apiKey: options.apiKey, authScheme: options.authScheme, errorFormat: options.errorFormat,
      explicitStream: options.explicitStream }, transport);
  if (options.protocol === 'anthropic') {
    if (options.thinking?.enabled && options.thinking.budgetTokens === undefined) throw new Error('Anthropic thinking requires budgetTokens');
    const { ChatAnthropic } = await import('@langchain/anthropic');
    const custom = options.authScheme === 'bearer' || options.errorFormat === 'body-code' || options.explicitStream === true;
    return new ChatAnthropic({
      anthropicApiKey: options.apiKey,
      model: options.model,
      temperature: options.thinking?.enabled ? undefined : options.temperature,
      maxTokens: options.maxTokens,
      maxRetries: options.maxRetries,
      clientOptions: { baseURL: options.baseURL, timeout: options.timeoutMs, maxRetries: 0,
        fetch: custom ? platformFetch(options.fetch) : options.fetch },
      ...(options.thinking ? { thinking: options.thinking.enabled
        ? { type: 'enabled' as const, budget_tokens: options.thinking.budgetTokens! }
        : { type: 'disabled' as const } } : {}),
    });
  }
  const { ChatOpenAI } = await import('@langchain/openai');
  const reasoning = options.thinking?.enabled && options.thinking.reasoningEffort !== 'none';
  const common = {
    apiKey: options.apiKey,
    model: options.model,
    ...(reasoning ? {} : { temperature: options.temperature }),
    maxTokens: options.maxTokens,
    streaming: options.streaming,
    maxRetries: options.maxRetries,
    configuration: {
      baseURL: options.baseURL,
      timeout: options.timeoutMs,
      maxRetries: 0,
      fetch: platformFetch(openAIChatFetch(options.fetch)),
    },
  };
  if (options.protocol === 'openai-responses') {
    // The Responses API has a typed `reasoning` object; Chat Completions' `thinking` kwarg does not apply.
    return new ChatOpenAI({
      ...common,
      useResponsesApi: true,
      ...(reasoning && options.thinking?.reasoningEffort
        ? { reasoning: { effort: options.thinking.reasoningEffort as 'low' } } : {}),
    });
  }
  return new ChatOpenAI({
    ...common,
    ...(options.thinking
      ? {
          modelKwargs: {
            thinking: options.thinking.enabled
              ? { type: 'enabled' }
              : { type: 'disabled' },
            ...(options.thinking.enabled && options.thinking.reasoningEffort
              ? { reasoning_effort: options.thinking.reasoningEffort } : {}),
          },
        }
      : {}),
  });
}

export interface LangChainEmbeddingOptions {
  apiKey: string;
  /** Defaults to zero so AICallWrapper can own retries. */
  maxRetries?: number;
  fetch?: typeof fetch;
  model: string;
  dimensions?: number;
  baseURL?: string;
  timeoutMs?: number;
  proxyUrl?: string;
  /** See {@link LangChainChatModelOptions.provider}. */
  provider?: string;
}

export async function createLangChainEmbeddingModel(
  options: LangChainEmbeddingOptions,
): Promise<OpenAIEmbeddings> {
  const { OpenAIEmbeddings: Embeddings } = await import('@langchain/openai');
  validateTransport(options);
  assertEndpointForProvider(options.provider, options.baseURL);
  return new Embeddings({
    maxRetries: options.maxRetries ?? 0,
    apiKey: options.apiKey,
    model: options.model,
    ...(options.dimensions ? { dimensions: options.dimensions } : {}),
    configuration: {
      baseURL: options.baseURL,
      timeout: options.timeoutMs,
      maxRetries: 0,
      fetch: options.fetch,
    },
  });
}
