import { describe, expect, it, vi } from 'vitest';
import { createPlatformFetch } from './platform-transport';

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' }, ...init });

describe('createPlatformFetch', () => {
  it('returns the transport unchanged for standard platforms', () => {
    const transport = vi.fn() as unknown as typeof fetch;
    expect(createPlatformFetch({ apiKey: 'k' }, transport)).toBe(transport);
  });

  it('sends the key as a bearer token instead of x-api-key', async () => {
    const transport = vi.fn(async () => json({ content: [] }));
    await createPlatformFetch({ apiKey: 'k', authScheme: 'bearer' }, transport as unknown as typeof fetch)(
      'https://gw.test/v1/messages', { headers: { 'x-api-key': 'k', 'anthropic-version': '2023-06-01' } });
    const headers = (transport.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(headers.get('x-api-key')).toBeNull();
    expect(headers.get('authorization')).toBe('Bearer k');
    expect(headers.get('anthropic-version')).toBe('2023-06-01');
  });

  it('turns an HTTP 200 body failure into the matching HTTP error', async () => {
    const call = (body: unknown) => createPlatformFetch({ apiKey: 'k', errorFormat: 'body-code' },
      (async () => json(body)) as unknown as typeof fetch)('https://gw.test/v1/responses');
    const limited = await call({ code: 429, msg: 'Too many requests' });
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: { message: 'Too many requests', type: 'platform_error', code: 429 } });
    expect((await call({ code: 455, msg: 'maintenance' })).status).toBe(503);
    expect((await call({ code: 501, msg: 'failed' })).status).toBe(502);
  });

  it('leaves successful payloads and event streams untouched', async () => {
    const wrap = (response: Response) => createPlatformFetch({ apiKey: 'k', errorFormat: 'body-code' },
      (async () => response) as unknown as typeof fetch)('https://gw.test');
    expect((await (await wrap(json({ choices: [{ message: { content: 'ok' } }] }))).json()).choices).toHaveLength(1);
    expect((await wrap(json({ code: 200, data: 1 }))).status).toBe(200);
    expect((await wrap(json({ code: 'E1', output: [] }))).status).toBe(200);
    const stream = new Response('data: {"code":500}\n\n', { headers: { 'content-type': 'text/event-stream' } });
    expect(await wrap(stream)).toBe(stream);
  });

  it('makes a missing stream flag explicit for platforms that stream by default', async () => {
    const transport = vi.fn(async () => json({ content: [] }));
    const send = createPlatformFetch({ apiKey: 'k', explicitStream: true }, transport as unknown as typeof fetch);
    await send('https://gw.test', { method: 'POST', body: JSON.stringify({ model: 'm' }) });
    await send('https://gw.test', { method: 'POST', body: JSON.stringify({ model: 'm', stream: true }) });
    const bodies = (transport.mock.calls as unknown as [string, RequestInit][]).map(([, init]) => JSON.parse(String(init.body)));
    expect(bodies).toEqual([{ model: 'm', stream: false }, { model: 'm', stream: true }]);
  });

  it('labels JSON replies that arrive without a content type', async () => {
    const send = createPlatformFetch({ apiKey: 'k', authScheme: 'bearer' },
      (async () => new Response(new TextEncoder().encode('{"content":[]}'), { status: 200 })) as unknown as typeof fetch);
    const response = await send('https://gw.test');
    expect(response.headers.get('content-type')).toBe('application/json');
    expect(await response.json()).toEqual({ content: [] });
  });
});
