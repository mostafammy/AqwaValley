interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * Fixed-window in-memory rate limiter suitable for single-instance guards.
 */
export class FixedWindowRateLimiter {
  private readonly store = new Map<string, RateLimitEntry>();

  constructor(private readonly now: () => number = () => Date.now()) {}

  check(key: string, maxRequests: number, windowMs: number): boolean {
    const now = this.now();
    const entry = this.store.get(key);

    if (!entry || entry.resetAt <= now) {
      this.store.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (entry.count >= maxRequests) {
      return false;
    }

    entry.count += 1;
    return true;
  }

  reset(key?: string): void {
    if (key === undefined) {
      this.store.clear();
      return;
    }
    this.store.delete(key);
  }
}
