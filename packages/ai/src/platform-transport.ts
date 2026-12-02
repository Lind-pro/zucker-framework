/**
 * Transport differences between AI platforms that speak a standard wire format.
 *
 * Aggregators (for example kie.ai) reuse the OpenAI or Anthropic request shapes but differ in how
 * they authenticate and how they report failures. Both are data on a route, so a new platform that
 * speaks an existing format needs configuration only.
 */

/** `default` keeps the SDK's own header (`Authorization` for OpenAI, `x-api-key` for Anthropic). */
export type AIAuthScheme = 'default' | 'bearer';

/**
 * `http`: failures use HTTP status codes (standard SDK behaviour).
 * `body-code`: failures arrive as HTTP 200 with a JSON body `{ "code": <non-200>, "msg": "..." }`.
 */
export type AIErrorFormat = 'http' | 'body-code';

export interface PlatformTransportOptions {
  apiKey: string;
  authScheme?: AIAuthScheme;
  errorFormat?: AIErrorFormat;
  /**
   * Send `stream: false` when the SDK omits the field. Needed for platforms whose default is
   * streaming, unlike the OpenAI and Anthropic APIs; a request that sets `stream` is unchanged.
   */
  explicitStream?: boolean;
}

/** Platform codes without a standard HTTP meaning, mapped so SDK retry classification stays correct. */
const NON_STANDARD_STATUS: Readonly<Record<number, number>> = { 455: 503, 501: 502, 505: 503 };

/** Body keys that mark a successful chat, responses or messages payload. */
const SUCCESS_KEYS = ['choices', 'output', 'content'] as const;

function headerRecord(headers: ConstructorParameters<typeof Headers>[0]): Headers {
  return new Headers(headers ?? {});
}

/** Converts a body-reported failure into the HTTP error the SDK already understands. */
async function surfaceBodyError(response: Response): Promise<Response> {
  if (!response.ok) return response;
  const type = response.headers.get('content-type') ?? '';
  if (type.includes('text/event-stream')) return response;
  const text = await response.clone().text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return response;
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return response;
  const record = body as Record<string, unknown>;
  const code = typeof record.code === 'number' ? record.code : typeof record.code === 'string' ? Number(record.code) : NaN;
  if (!Number.isInteger(code) || code === 200) return response;
  // A native payload that happens to carry a top-level `code` field is still a success.
  if (SUCCESS_KEYS.some((key) => key in record)) return response;
  const status = NON_STANDARD_STATUS[code] ?? (code >= 400 && code <= 599 ? code : 502);
  const message = typeof record.msg === 'string' ? record.msg : typeof record.message === 'string' ? record.message : 'Platform request failed';
  return new Response(JSON.stringify({ error: { message: message.slice(0, 1_000), type: 'platform_error', code } }), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Some platforms omit Content-Type on JSON replies; SDKs then skip parsing the body. */
async function labelJson(response: Response): Promise<Response> {
  if (response.headers.get('content-type') || !response.body) return response;
  const text = await response.text();
  const headers = new Headers(response.headers);
  try {
    JSON.parse(text);
    headers.set('content-type', 'application/json');
  } catch {
    // Not JSON: return the body unchanged without a guessed type.
  }
  return new Response(text, { status: response.status, statusText: response.statusText, headers });
}

function withStreamFlag(body: string): string {
  try {
    const parsed: unknown = JSON.parse(body);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || 'stream' in parsed) return body;
    return JSON.stringify({ ...parsed, stream: false });
  } catch {
    return body;
  }
}

/**
 * Wraps a fetch transport with a platform's authentication and error conventions.
 * Returns the transport unchanged when the platform uses the SDK defaults.
 */
export function createPlatformFetch(
  options: PlatformTransportOptions,
  transport: typeof fetch = globalThis.fetch,
): typeof fetch {
  const bearer = options.authScheme === 'bearer';
  const bodyErrors = options.errorFormat === 'body-code';
  const explicitStream = options.explicitStream === true;
  if (!bearer && !bodyErrors && !explicitStream) return transport;
  return async (input, init) => {
    let request = init;
    if (bearer) {
      const headers = headerRecord(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      headers.delete('x-api-key');
      headers.set('authorization', `Bearer ${options.apiKey}`);
      request = { ...init, headers };
    }
    if (explicitStream && typeof request?.body === 'string') {
      request = { ...request, body: withStreamFlag(request.body) };
    }
    const response = await labelJson(await transport(input, request));
    return bodyErrors ? surfaceBodyError(response) : response;
  };
}
