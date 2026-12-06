export class HttpError extends Error {
  constructor(service: string, public status: number, body: string) {
    super(`${service} error: ${status} ${body.slice(0, 300)}`);
  }
}

// Setup problems (missing key, missing recording) that retrying can't fix.
export class PermanentError extends Error {}

// Network drops, timeouts, rate limits and server errors are worth retrying.
// Other 4xx (bad key, bad request) will fail the same way every time.
export function isRetryable(e: unknown): boolean {
  if (e instanceof PermanentError) return false;
  if (e instanceof HttpError) return e.status === 408 || e.status === 409 || e.status === 429 || e.status >= 500;
  return true;
}

const BACKOFF_MS = [0, 1_000, 3_000, 8_000];

// Runs fn up to BACKOFF_MS.length times with growing waits between tries.
// Each attempt gets an AbortSignal that fires after timeoutMs, so a request
// left hanging by a dropped connection doesn't block forever.
export async function retry<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  { timeoutMs }: { timeoutMs: number },
): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < BACKOFF_MS.length; i++) {
    if (BACKOFF_MS[i]) await new Promise((r) => setTimeout(r, BACKOFF_MS[i]));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fn(controller.signal);
    } catch (e) {
      lastErr = e;
      if (!isRetryable(e)) break;
      console.warn(`[retry] attempt ${i + 1} failed:`, (e as any)?.message);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}
