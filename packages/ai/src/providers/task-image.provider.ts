import { assertAllowedOutboundUrl, createPublicFetch } from '@zucker-framework/core';
import { providerRequestSignal } from '../abort-signal';
import {
  ImageProviderConfigError,
  type ImageProvider,
  type ImageProviderOptions,
  type ImageProviderResult,
  type ImageProviderSource,
} from '../image-provider';
import { MediaTaskStatus, MediaType, type MediaGenerationConfig, type MediaTaskResult } from '../media.interface';
import { ProviderHttpError } from '../provider-http-error';
import type { HttpAsyncTaskAdapterConfig, HttpAsyncTaskTransport } from './http-async-task.config';
import { HttpAsyncTaskMediaProvider } from './http-async-task.provider';

/**
 * Upload step for source images, for task APIs that only accept image URLs.
 * The image is sent as a base64 data URL in a JSON body; the response holds its public URL.
 */
export interface TaskImageUploadConfig {
  /** Upload origin (may differ from the task API). Same https/public-host rules as the adapter. */
  baseUrl: string;
  /** Path relative to `baseUrl`, starting with `/`. */
  path: string;
  /** Body field that receives `data:<mime>;base64,<data>`. */
  dataField: string;
  /** Body field that receives a generated file name. Optional. */
  fileNameField?: string;
  /** Static, non-secret body fields, e.g. a storage folder. */
  body?: Readonly<Record<string, unknown>>;
  /** Dotted path of the uploaded file's URL in the response. */
  urlPath: string;
  /** Largest source image accepted, in bytes. Default 10 MiB. */
  maxImageBytes?: number;
}

/** The submit/poll description; the provider adds the image media type and its models. */
export type TaskImageAdapterConfig = Omit<HttpAsyncTaskAdapterConfig, 'mediaType' | 'models' | 'maxOutputs'>;

export interface TaskImageProviderConfig {
  apiKey: string;
  /** Model sent for text-to-image requests. */
  model: string;
  /** Model sent for edits. Without it the provider offers no `editImage`. */
  editModel?: string;
  adapter: TaskImageAdapterConfig;
  /** Required with `editModel` when the API takes source images as URLs. */
  upload?: TaskImageUploadConfig;
  /** First poll delay; later polls back off up to 15 s. Default 3000 ms. */
  pollIntervalMs?: number;
  /** Give up waiting after this long (the task may still finish on the platform). Default 15 min. */
  maxWaitMs?: number;
  /** Per-request timeout for submit, poll, upload and download. Default 60 s. */
  requestTimeoutMs?: number;
  /** Largest generated image accepted, in bytes. Default 30 MiB. */
  maxImageBytes?: number;
  /** Test transport for every request (adapter, upload and download). */
  transport?: HttpAsyncTaskTransport;
}

const MAX_POLL_INTERVAL_MS = 15_000;

/**
 * Image generation through a "submit, then poll" API (aggregators such as kie.ai).
 * Each call creates exactly one task: the provider never resubmits, so it satisfies the
 * single-attempt contract. Polls and downloads are reads of that one task.
 */
export class TaskImageProvider implements ImageProvider {
  readonly providerType: string;
  readonly modelId: string;
  readonly supportsSingleAttempt = true;
  readonly editImage?: (prompt: string, images: ImageProviderSource[], options?: ImageProviderOptions) => Promise<ImageProviderResult>;
  private readonly tasks: HttpAsyncTaskMediaProvider;
  private readonly send: (url: string, init: RequestInit) => Promise<Response>;

  constructor(private readonly config: TaskImageProviderConfig) {
    if (!config?.apiKey) throw new ImageProviderConfigError('Task image provider requires an API key');
    if (!config.model) throw new ImageProviderConfigError('Task image provider requires a model');
    if (config.editModel && !config.upload) throw new ImageProviderConfigError('Image editing requires an upload configuration');
    const models = [config.model, ...(config.editModel && config.editModel !== config.model ? [config.editModel] : [])]
      .map((id) => ({ id, name: id, mediaType: MediaType.IMAGE }));
    this.tasks = new HttpAsyncTaskMediaProvider({ ...config.adapter, mediaType: MediaType.IMAGE, models, maxOutputs: 1 }, config.transport);
    this.providerType = this.tasks.name;
    this.modelId = config.model;
    this.send = config.transport?.fetch ?? createPublicFetch({ allowedProtocols: ['https:'], allowedPorts: [443], resolve: config.transport?.resolve });
    if (config.upload) {
      checkHttps(config.upload.baseUrl, 'upload.baseUrl');
      if (!/^\/(?!\/)[^\s\\#]*$/.test(config.upload.path)) throw new ImageProviderConfigError('upload.path must start with a single /');
    }
    if (config.editModel) {
      if (!this.tasks.getCapabilities().referenceInput) throw new ImageProviderConfigError('Image editing requires a mapped reference image field');
      this.editImage = (prompt, images, options) => this.edit(prompt, images, options);
    }
  }

  async generateImage(prompt: string, options?: ImageProviderOptions): Promise<ImageProviderResult> {
    return this.run(prompt, { modelId: this.config.model }, options);
  }

  private async edit(prompt: string, images: ImageProviderSource[], options?: ImageProviderOptions): Promise<ImageProviderResult> {
    if (!images.length) throw new ImageProviderConfigError('Image editing needs at least one source image');
    const max = this.tasks.getCapabilities().maxReferences;
    if (images.length > max) throw new ImageProviderConfigError(`Image editing accepts at most ${max} source images`);
    const urls: string[] = [];
    for (const image of images) urls.push(await this.upload(image, options?.signal));
    const references = this.tasks.getCapabilities().referenceInput === 'multiple' ? { referenceImageUrls: urls } : { referenceImageUrl: urls[0] };
    return this.run(prompt, { modelId: this.config.editModel ?? this.config.model, ...references }, options);
  }

  private async run(prompt: string, request: Partial<MediaGenerationConfig> & { modelId: string },
    options: ImageProviderOptions | undefined): Promise<ImageProviderResult> {
    if (options?.maxRetries !== undefined && options.maxRetries !== 0) {
      throw new ImageProviderConfigError('Image provider maxRetries only supports 0');
    }
    if ((options?.numberOfImages ?? 1) !== 1) throw new ImageProviderConfigError('Task image provider returns one image per call');
    const signal = options?.signal;
    const call: MediaGenerationConfig = { apiKey: this.config.apiKey, timeoutMs: this.config.requestTimeoutMs ?? 60_000, signal, ...request };
    const started = Date.now();
    let task: MediaTaskResult = await this.tasks.generate(prompt, call);
    let delay = this.config.pollIntervalMs ?? 3_000;
    const deadline = started + (this.config.maxWaitMs ?? 15 * 60_000);
    while (task.status === MediaTaskStatus.PENDING || task.status === MediaTaskStatus.PROCESSING) {
      if (Date.now() + delay > deadline) {
        throw new ProviderHttpError(this.providerType, 504, `Task ${task.taskId} did not finish within the wait limit`);
      }
      await sleep(delay, signal);
      delay = Math.min(MAX_POLL_INTERVAL_MS, Math.round(delay * 1.5));
      task = await this.tasks.getTaskStatus(task.taskId, call);
    }
    if (task.status !== MediaTaskStatus.COMPLETED || !task.result?.url) {
      throw new ProviderHttpError(this.providerType, 502, task.error ?? 'Image task failed');
    }
    const image = await this.download(task.result.url, signal);
    return {
      ...image,
      providerMeta: {
        provider: this.providerType,
        model: request.modelId,
        taskId: task.taskId,
        costUsd: task.result.cost,
        durationMs: Date.now() - started,
      },
    };
  }

  private async upload(image: ImageProviderSource, signal: AbortSignal | undefined): Promise<string> {
    const upload = this.config.upload;
    if (!upload) throw new ImageProviderConfigError('Image editing requires an upload configuration');
    if (!/^image\/[a-z0-9.+-]+$/i.test(image.mimeType)) throw new ImageProviderConfigError('Source image needs an image MIME type');
    if (Buffer.byteLength(image.imageBase64, 'base64') > (upload.maxImageBytes ?? 10 * 1024 * 1024)) {
      throw new ImageProviderConfigError('Source image is too large for this platform');
    }
    const body: Record<string, unknown> = structuredClone({ ...(upload.body ?? {}) });
    body[upload.dataField] = `data:${image.mimeType};base64,${image.imageBase64}`;
    if (upload.fileNameField) body[upload.fileNameField] = `source-${Date.now()}.${image.mimeType.split('/')[1].replace(/[^a-z0-9]/gi, '') || 'png'}`;
    const url = checkHttps(`${upload.baseUrl.replace(/\/$/, '')}${upload.path}`, 'upload URL');
    const response = await this.send(url.href, {
      method: 'POST', redirect: 'manual',
      headers: { authorization: `Bearer ${this.config.apiKey}`, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body),
      signal: providerRequestSignal(signal, this.config.requestTimeoutMs ?? 60_000),
    });
    const text = await response.text();
    if (!response.ok) throw new ProviderHttpError(this.providerType, response.status, 'Source image upload failed');
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new ProviderHttpError(this.providerType, 502, 'Upload response is not JSON');
    }
    const uploaded = readPath(data, upload.urlPath);
    if (typeof uploaded !== 'string') throw new ProviderHttpError(this.providerType, 502, 'Upload response has no file URL');
    return checkHttps(uploaded, 'uploaded file URL').href;
  }

  private async download(url: string, signal: AbortSignal | undefined): Promise<Pick<ImageProviderResult, 'imageBase64' | 'mimeType'>> {
    const target = checkHttps(url, 'result URL');
    const response = await this.send(target.href, {
      method: 'GET', redirect: 'manual', signal: providerRequestSignal(signal, this.config.requestTimeoutMs ?? 60_000),
    });
    if (!response.ok) throw new ProviderHttpError(this.providerType, response.status, 'Result image download failed');
    const mimeType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!mimeType.startsWith('image/')) throw new ProviderHttpError(this.providerType, 502, 'Result is not an image');
    const limit = this.config.maxImageBytes ?? 30 * 1024 * 1024;
    const bytes = await readBoundedBytes(response, limit, this.providerType);
    return { imageBase64: bytes.toString('base64'), mimeType };
  }
}

/** https on 443, no credentials or IP literals; the public-address check happens in `createPublicFetch`. */
function checkHttps(input: string, label: string): URL {
  try {
    const hostname = new URL(input).hostname;
    return assertAllowedOutboundUrl(input, { allowedHosts: [hostname], allowedProtocols: ['https:'], allowedPorts: [443] });
  } catch (error) {
    throw new ImageProviderConfigError(`${label} refused: ${error instanceof Error ? error.message : 'invalid'}`);
  }
}

function readPath(value: unknown, path: string): unknown {
  let current = value;
  for (const segment of path.split('.')) {
    if (current === null || typeof current !== 'object' || !Object.hasOwn(current, segment)) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

async function readBoundedBytes(response: Response, limit: number, provider: string): Promise<Buffer> {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > limit) {
    await response.body?.cancel().catch(() => undefined);
    throw new ProviderHttpError(provider, 502, 'Result image too large');
  }
  if (!response.body) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      throw new ProviderHttpError(provider, 502, 'Result image too large');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

function sleep(ms: number, signal: AbortSignal | undefined): Promise<void> {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
