/**
 * The key that marks every copy of one tool call as the same call.
 *
 * AI Connect sends it on its own since its commit of 24 December 2026, but 0.1.27, the newest
 * version on npm as this was written, does not. The page adds it to a call that has none, under
 * the same name, so a later version that sends its own is left alone.
 */
export const C_IdempotencyKeyMeta = "app.tensorpass/idempotencyKey";

const C_KeyBytes = 16;

type T_Fetch = (url: string | URL, init?: RequestInit) => Promise<Response>;

export function createIdempotencyKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(C_KeyBytes));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Puts the key in the body before the request leaves. When a connection drops, the browser repeats
 * the request below `fetch`, so each copy carries the body, and the key, of the first.
 */
export function withIdempotencyKey(send: T_Fetch): T_Fetch {
  return (url, init) => {
    if (typeof init?.body !== "string") {
      return send(url, init);
    }
    const message = JSON.parse(init.body);
    const meta = message.params?._meta;
    if (message.method !== "tools/call" || meta?.[C_IdempotencyKeyMeta]) {
      return send(url, init);
    }
    const params = {
      ...message.params,
      _meta: { ...meta, [C_IdempotencyKeyMeta]: createIdempotencyKey() },
    };
    return send(url, { ...init, body: JSON.stringify({ ...message, params }) });
  };
}
