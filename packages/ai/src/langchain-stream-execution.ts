import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { BaseCallbackHandler } from '@langchain/core/callbacks/base';
import { HumanMessage, SystemMessage, type AIMessageChunk, type UsageMetadata } from '@langchain/core/messages';
import { z } from 'zod';
import { jsonrepair } from 'jsonrepair';
import { extractJsonCandidate } from '@zucker-framework/common';
import {
  withStreamIdleTimeout,
  StreamIdleTimeoutError,
  deepStripNullBytes,
} from '@zucker-framework/core';
import { createAbortScope } from './abort-signal';
import {
  validateStructuredOutput,
  describeStructuredOutputFailure,
  StructuredOutputValidationError,
  StructuredOutputEmptyError,
} from './structured-output';

export interface LangChainStreamStats {
  chunkCount: number;
  elapsedMs: number;
}
export interface LangChainStreamOptions {
  signal?: AbortSignal;
  /** Omit to preserve a consumer's existing unbounded stream. */
  idleTimeoutMs?: number;
  idleError?: (idleMs: number) => Error;
  onFirstChunk?: (elapsedMs: number) => void;
  onComplete?: (stats: LangChainStreamStats) => void;
}

async function consumeStream<T>(
  open: (signal: AbortSignal) => Promise<AsyncIterable<T>>,
  consume: (chunk: T) => void | Promise<void>,
  options: LangChainStreamOptions,
): Promise<LangChainStreamStats> {
  const startedAt = Date.now();
  const { controller, dispose } = createAbortScope(options.signal);
  let chunkCount = 0;
  try {
    const raw = await open(controller.signal);
    const stream =
      options.idleTimeoutMs === undefined
        ? raw
        : withStreamIdleTimeout(raw, options.idleTimeoutMs, {
            onIdle: () => controller.abort(),
            createError:
              options.idleError ?? ((ms) => new StreamIdleTimeoutError(`Stream idle for ${ms}ms`)),
          });
    for await (const chunk of stream) {
      controller.signal.throwIfAborted();
      chunkCount++;
      if (chunkCount === 1) options.onFirstChunk?.(Date.now() - startedAt);
      await consume(chunk);
      controller.signal.throwIfAborted();
    }
    controller.signal.throwIfAborted();
  } catch (error) {
    controller.abort();
    throw error;
  } finally {
    dispose();
  }
  const stats = { chunkCount, elapsedMs: Date.now() - startedAt };
  options.onComplete?.(stats);
  return stats;
}

export interface LangChainTextResult extends LangChainStreamStats {
  text: string;
  reasoningCharCount: number;
  /** Last explicit provider finish reason from streamed message metadata, independent of callbacks. */
  finishReason?: string;
  /** Last usage-bearing chunk, preserving the model adapter's aggregation semantics. */
  usage?: UsageMetadata;
}
export interface LangChainInvocationOptions extends LangChainStreamOptions {
  model: BaseChatModel;
  systemPrompt: string;
  userPrompt: string;
  callbacks?: BaseCallbackHandler[];
  /** Answer text only, in stream order. Awaited; consumer failures abort the call. */
  onTextDelta?: (delta: string) => void | Promise<void>;
}

export interface LangChainMessageInvocationOptions extends LangChainStreamOptions {
  model: Pick<BaseChatModel, 'stream'>;
  messages: Parameters<BaseChatModel['stream']>[0];
  callbacks?: BaseCallbackHandler[];
  /** Answer text only, in stream order. Awaited; consumer failures abort the call. */
  onTextDelta?: (delta: string) => void | Promise<void>;
  /** Defaults to true for compatibility with the prompt-based collector. */
  trim?: boolean;
}

/** Collect answer chunks separately from reasoning; no automatic retry or business empty-result policy. */
export async function collectLangChainText(
  options: LangChainInvocationOptions | LangChainMessageInvocationOptions,
): Promise<LangChainTextResult> {
  const chunks: string[] = [];
  let reasoningCharCount = 0;
  let usage: UsageMetadata | undefined;
  let finishReason: string | undefined;
  const stats = await consumeStream(
    (signal) =>
      options.model.stream(
        'messages' in options
          ? options.messages
          : [new SystemMessage(options.systemPrompt), new HumanMessage(options.userPrompt)],
        { signal, callbacks: options.callbacks },
      ),
    async (chunk) => {
      const text =
        typeof chunk.content === 'string'
          ? chunk.content
          : Array.isArray(chunk.content)
            ? chunk.content
                .flatMap((block) =>
                  typeof block === 'object' &&
                  block !== null &&
                  block.type === 'text' &&
                  typeof block.text === 'string'
                    ? [block.text]
                    : [],
                )
                .join('')
            : '';
      if (text) {
        chunks.push(text);
        await options.onTextDelta?.(text);
      }
      if (chunk.usage_metadata) usage = chunk.usage_metadata;
      const reason = chunk.response_metadata?.finish_reason ?? chunk.response_metadata?.stop_reason;
      if (typeof reason === 'string') finishReason = reason;
      const reasoning = chunk.additional_kwargs?.reasoning_content;
      if (typeof reasoning === 'string') reasoningCharCount += reasoning.length;
    },
    options,
  );
  const text = chunks.join('');
  return {
    ...stats,
    text: 'trim' in options && options.trim === false ? text : text.trim(),
    reasoningCharCount,
    ...(finishReason !== undefined ? { finishReason } : {}),
    ...(usage ? { usage } : {}),
  };
}

export interface StructureRepairContext {
  error: unknown;
  paths: string[];
  previousOutput: string;
  schemaInstruction: string;
}
export interface LangChainStructuredOptions<T> extends LangChainInvocationOptions {
  schema: z.ZodType<T>;
  method: 'functionCalling' | 'jsonMode';
  /** Optional consumer-selected object key; omitted means strict root validation. */
  rootArrayField?: string;
  /** Explicit one-attempt recovery policy. Omitting this never calls a provider again. */
  repair?: (context: StructureRepairContext) => Promise<string>;
  onRepairJsonError?: (error: unknown) => void;
  onRepairSuccess?: () => void;
}

export function structuredSchemaInstruction(schema: z.ZodType): string {
  return `Return only a JSON value matching this schema. Do not return the schema itself.\n${JSON.stringify(z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }))}`;
}

const STRUCTURED_TOOL = 'extract';

/**
 * Function-calling structured output, streamed and assembled here rather than by a provider's
 * output parser: LangChain's Anthropic parser reads the tool input from the first stream chunk,
 * which is still empty, and fails even though the complete arguments arrive later.
 */
async function streamToolArguments<T>(
  options: LangChainStructuredOptions<T>,
  messages: Array<SystemMessage | HumanMessage>,
): Promise<unknown> {
  if (typeof options.model.bindTools !== 'function') {
    throw new Error('functionCalling structured output requires a model that supports tool calling');
  }
  const bound = options.model.bindTools(
    [{ name: STRUCTURED_TOOL, description: 'Return the structured result.', schema: options.schema }],
    { tool_choice: STRUCTURED_TOOL },
  );
  let message: AIMessageChunk | undefined;
  await consumeStream(
    (signal) => bound.stream(messages, { signal, callbacks: options.callbacks }),
    (chunk) => {
      message = message ? message.concat(chunk) : chunk;
    },
    options,
  );
  // Parse the complete argument text strictly: LangChain's partial-JSON reading would accept
  // truncated output as a smaller object and bypass the repair path.
  const chunk = message?.tool_call_chunks?.find((item) => item.name === STRUCTURED_TOOL) ?? message?.tool_call_chunks?.[0];
  const text = typeof message?.content === 'string' ? message.content : '';
  const raw = chunk?.args ?? text;
  if (!raw.trim()) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    // Same shape as LangChain's parser failure, so the caller's single repair attempt still applies.
  }
  throw Object.assign(new Error(`Failed to parse. Text: "${raw.slice(0, 2_000)}"`), { llmOutput: raw });
}

/** LangChain structured stream execution, local repair and schema transforms/defaults. */
export async function executeLangChainStructured<T>(
  options: LangChainStructuredOptions<T>,
): Promise<T> {
  const instruction = structuredSchemaInstruction(options.schema);
  const system =
    options.method === 'jsonMode'
      ? `${options.systemPrompt}\n\n${instruction}`
      : options.systemPrompt;
  const messages = [new SystemMessage(system), new HumanMessage(options.userPrompt)];
  let result: unknown;
  try {
    if (options.method === 'functionCalling') {
      result = await streamToolArguments(options, messages);
    } else {
      const structured = options.model.withStructuredOutput(options.schema, { method: options.method });
      await consumeStream(
        (signal) => structured.stream(messages, { signal, callbacks: options.callbacks }),
        (chunk) => {
          result = chunk;
        },
        options,
      );
    }
  } catch (error) {
    // A stalled/cancelled connection is not a parser failure; never repair it.
    if (error instanceof StreamIdleTimeoutError || options.signal?.aborted) throw error;
    const message = error instanceof Error ? error.message : String(error);
    const parseFailure = ['Failed to parse', 'Unterminated', 'OUTPUT_PARSING_FAILURE'].some(
      (part) => message.includes(part),
    );
    if (!parseFailure || !options.repair) throw error;
    const parser = error as {
      llmOutput?: unknown;
      cause?: { issues?: Array<{ path?: unknown[] }> };
    };
    const paths =
      parser.cause?.issues
        ?.map((issue) => issue.path?.join('.'))
        .filter((path): path is string => Boolean(path))
        .slice(0, 12) ?? [];
    const raw = await options.repair({
      error,
      paths,
      previousOutput: typeof parser.llmOutput === 'string' ? parser.llmOutput.slice(0, 16000) : '',
      schemaInstruction: instruction,
    });
    const candidate = extractJsonCandidate(raw);
    let repaired: unknown;
    try {
      repaired = JSON.parse(jsonrepair(candidate.text));
    } catch (repairError) {
      options.onRepairJsonError?.(repairError);
      throw error;
    }
    const validated = validateStructuredOutput(options.schema, repaired, options.rootArrayField);
    if (!validated.success)
      throw new StructuredOutputValidationError(
        describeStructuredOutputFailure(repaired, validated.error.issues, candidate.truncated),
        validated.error.issues,
        'repair',
        { cause: error },
      );
    options.onRepairSuccess?.();
    return deepStripNullBytes(validated.data);
  }
  if (result === undefined) throw new StructuredOutputEmptyError();
  const validated = validateStructuredOutput(options.schema, result, options.rootArrayField);
  if (!validated.success)
    throw new StructuredOutputValidationError(
      describeStructuredOutputFailure(result, validated.error.issues, false),
      validated.error.issues,
      'direct',
    );
  return deepStripNullBytes(validated.data);
}
