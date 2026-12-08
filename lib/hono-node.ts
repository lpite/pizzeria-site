import type { IncomingMessage, ServerResponse } from 'node:http';
import type { VercelRequest } from '@vercel/node';

/**
 * Minimal adapter between @vercel/node (IncomingMessage/ServerResponse)
 * and a fetch-style handler such as a Hono app. Keeps the export shape as
 * a plain default function, which every @vercel/node version supports.
 *
 * Note: @vercel/node pre-reads the request stream into `request.body`
 * before invoking the handler, so the Web Request body is rebuilt from
 * that instead of re-streaming the (already consumed) socket.
 */
export async function handleFetch(
  fetch: (request: Request) => Response | Promise<Response>,
  nodeReq: IncomingMessage,
  nodeRes: ServerResponse
): Promise<void> {
  const protocol =
    (nodeReq.headers['x-forwarded-proto'] as string | undefined) ?? 'http';
  const host = nodeReq.headers.host ?? 'localhost';
  const url = `${protocol}://${host}${nodeReq.url ?? '/'}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(nodeReq.headers)) {
    if (value === undefined || key === 'host' || key === 'connection') {
      continue;
    }
    if (Array.isArray(value)) {
      for (const v of value) {
        headers.append(key, v);
      }
    } else {
      headers.set(key, value);
    }
  }

  const hasBody = nodeReq.method !== 'GET' && nodeReq.method !== 'HEAD';
  const contentType = nodeReq.headers['content-type'] ?? '';
  let bodyInit: BodyInit | undefined;
  let useDuplex = false;
  if (hasBody) {
    // Prefer the pre-parsed body: @vercel/node consumes the socket stream
    // before the handler runs (dev and prod alike).
    const parsed = (nodeReq as VercelRequest).body as unknown;
    if (parsed !== undefined && parsed !== null) {
      if (typeof parsed === 'string') {
        bodyInit = parsed;
      } else if (Buffer.isBuffer(parsed)) {
        bodyInit = new Uint8Array(parsed);
      } else if (
        typeof parsed === 'object' &&
        contentType.includes('application/x-www-form-urlencoded')
      ) {
        // LiqPay callbacks arrive as urlencoded forms; Vercel pre-parses
        // them into objects, so re-encode to keep Hono's parseBody working.
        bodyInit = new URLSearchParams(
          Object.entries(parsed as Record<string, unknown>).map(
            ([key, value]) => [key, String(value)]
          )
        ).toString();
      } else {
        bodyInit = JSON.stringify(parsed);
      }
    } else {
      // Fallback for runtimes that leave the stream untouched.
      bodyInit = nodeReq as unknown as BodyInit;
      useDuplex = true;
    }
  }
  const request = new Request(url, {
    method: nodeReq.method,
    headers,
    body: bodyInit,
    // Required by undici when the body is a stream.
    ...(useDuplex ? { duplex: 'half' as const } : {}),
  });

  const response = await fetch(request);

  nodeRes.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') {
      return;
    }
    nodeRes.setHeader(key, value);
  });
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    nodeRes.setHeader('set-cookie', setCookies);
  }

  if (response.body && nodeReq.method !== 'HEAD') {
    nodeRes.end(Buffer.from(await response.arrayBuffer()));
  } else {
    nodeRes.end();
  }
}
