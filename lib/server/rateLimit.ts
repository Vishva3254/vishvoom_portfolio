/** On Vercel this header is set by the platform, so visitors cannot choose their own */
export const clientIp = (headers: Headers) => headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

/** Best-effort limit per visitor. It is kept in memory, so each server instance counts separately. */
export function createRateLimiter(maxRequests: number, windowMs: number) {
  const visitors = new Map<string, number[]>();
  return (key: string) => {
    const now = Date.now();
    if (visitors.size > 5000) {
      for (const [other, times] of visitors) {
        if (now - times[times.length - 1] > windowMs) visitors.delete(other);
      }
    }
    const recent = (visitors.get(key) ?? []).filter((time) => now - time < windowMs);
    if (recent.length >= maxRequests) return true;
    visitors.set(key, [...recent, now]);
    return false;
  };
}
