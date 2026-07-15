// Immediate retry with no backoff — transient network/API failures often
// succeed on the very next attempt. `attempts` is the total number of tries.
export async function retry<T>(fn: () => Promise<T>, attempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (i < attempts - 1) console.warn(`[retry] attempt ${i + 1} failed, retrying:`, (e as any)?.message);
    }
  }
  throw lastErr;
}
