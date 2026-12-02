import { describe, expect, it, vi } from 'vitest';
import { ImageProviderConfigError } from '../image-provider';
import { TaskImageProvider, type TaskImageProviderConfig } from './task-image.provider';

const PNG = Buffer.from('synthetic-png-bytes');
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

/** A kie.ai-shaped platform described only by configuration. */
const config = (fetch: (url: string, init: RequestInit) => Promise<Response>, overrides: Partial<TaskImageProviderConfig> = {}): TaskImageProviderConfig => ({
  apiKey: 'synthetic-key',
  model: 'image-t2i',
  editModel: 'image-i2i',
  pollIntervalMs: 1,
  adapter: {
    id: 'synthetic-gateway',
    baseUrl: 'https://api.gateway.example',
    envelope: { codePath: 'code', successValues: [200], messagePath: 'msg' },
    submit: {
      path: '/api/v1/jobs/createTask',
      body: { input: { resolution: '1K' } },
      fields: { prompt: 'input.prompt', referenceImageUrls: 'input.input_urls' },
      taskIdPath: 'data.taskId',
    },
    poll: {
      path: '/api/v1/jobs/recordInfo?taskId={taskId}',
      statusPath: 'data.state',
      status: { pending: ['waiting', 'queuing'], processing: ['generating'], completed: ['success'], failed: ['fail'] },
      outputPath: 'data.response.resultUrls',
      errorPath: 'data.failMsg',
      costPath: 'data.creditsConsumed',
      costScale: 0.005,
    },
    maxReferences: 4,
  },
  upload: { baseUrl: 'https://upload.gateway.example', path: '/api/file-base64-upload', dataField: 'base64Data',
    fileNameField: 'fileName', body: { uploadPath: 'sources' }, urlPath: 'data.downloadUrl' },
  transport: { fetch },
  ...overrides,
});

function platform(states: string[]) {
  const requests: { url: string; body?: unknown; auth?: string | null }[] = [];
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    requests.push({ url, body: init.body ? JSON.parse(String(init.body)) : undefined, auth: new Headers(init.headers).get('authorization') });
    if (url.endsWith('/createTask')) return json({ code: 200, data: { taskId: 'task-1' } });
    if (url.includes('/recordInfo')) {
      const state = states.shift() ?? 'success';
      return json({ code: 200, data: { state, failMsg: 'content refused', creditsConsumed: 6,
        ...(state === 'success' ? { response: { resultUrls: ['https://files.gateway.example/out.png'] } } : {}) } });
    }
    if (url.endsWith('/api/file-base64-upload')) return json({ code: 200, data: { downloadUrl: 'https://files.gateway.example/src.png' } });
    if (url === 'https://files.gateway.example/out.png') return new Response(PNG, { headers: { 'content-type': 'image/png' } });
    throw new Error(`unexpected ${url}`);
  });
  return { fetch, requests };
}

describe('TaskImageProvider', () => {
  it('submits one task, polls until it finishes and returns the downloaded image', async () => {
    const { fetch, requests } = platform(['queuing', 'generating', 'success']);
    const result = await new TaskImageProvider(config(fetch)).generateImage('a hinge', { maxRetries: 0 });
    expect(result).toMatchObject({ imageBase64: PNG.toString('base64'), mimeType: 'image/png' });
    expect(result.providerMeta).toMatchObject({ taskId: 'task-1', model: 'image-t2i', costUsd: 0.03 });
    expect(requests.filter((r) => r.url.endsWith('/createTask'))).toHaveLength(1);
    expect(requests[0]).toMatchObject({ auth: 'Bearer synthetic-key', body: { model: 'image-t2i', input: { resolution: '1K', prompt: 'a hinge' } } });
    expect(requests.filter((r) => r.url.includes('/recordInfo'))).toHaveLength(3);
  });

  it('uploads source images and edits with the edit model', async () => {
    const { fetch, requests } = platform(['success']);
    await new TaskImageProvider(config(fetch)).editImage!('add label 14', [{ imageBase64: PNG.toString('base64'), mimeType: 'image/png' }]);
    const upload = requests.find((r) => r.url.endsWith('/api/file-base64-upload'));
    expect(upload?.body).toMatchObject({ uploadPath: 'sources', base64Data: `data:image/png;base64,${PNG.toString('base64')}` });
    expect(requests.find((r) => r.url.endsWith('/createTask'))?.body).toMatchObject({
      model: 'image-i2i', input: { prompt: 'add label 14', input_urls: ['https://files.gateway.example/src.png'] } });
  });

  it('reports platform failures without resubmitting', async () => {
    const failed = platform(['fail']);
    await expect(new TaskImageProvider(config(failed.fetch)).generateImage('x')).rejects.toThrow('content refused');
    expect(failed.requests.filter((r) => r.url.endsWith('/createTask'))).toHaveLength(1);
    const refused = vi.fn(async () => json({ code: 402, msg: 'Credits insufficient' }));
    await expect(new TaskImageProvider(config(refused)).generateImage('x')).rejects.toMatchObject({ status: 402 });
  });

  it('stops polling when the caller aborts', async () => {
    const { fetch } = platform(Array(1000).fill('generating'));
    const controller = new AbortController();
    const pending = new TaskImageProvider(config(fetch, { pollIntervalMs: 20 })).generateImage('x', { signal: controller.signal });
    setTimeout(() => controller.abort(new Error('cancelled')), 30);
    await expect(pending).rejects.toThrow('cancelled');
  });

  it('offers editing only when an edit model and upload are configured', () => {
    const { fetch } = platform([]);
    expect(new TaskImageProvider(config(fetch, { editModel: undefined })).editImage).toBeUndefined();
    expect(() => new TaskImageProvider(config(fetch, { upload: undefined }))).toThrow(ImageProviderConfigError);
  });
});
