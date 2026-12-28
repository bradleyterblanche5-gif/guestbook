import { and, eq, lt, sql as dsql } from "drizzle-orm";
import { rateLimits } from "@/db/schema";
import { clientIpFromHeaders } from "@/lib/client-ip";
import { config } from "@/lib/config";
import { db } from "@/lib/db";
import { hashKey } from "@/lib/hash";

export type RateLimitResult =
  | { ok: true; remaining: number; resetAt: Date }
  | { ok: false; remaining: 0; resetAt: Date };

export type RateLimitOptions = {
  max: number;
  windowMs: number;
};

/**
 * PostgreSQL-backed fixed-window rate limit.
 * Keys are hashed; raw IPs/tokens are not stored as plaintext primary data.
 */
export async function checkRateLimit(
  bucket: string,
  clientKey: string,
  options?: RateLimitOptions,
): Promise<RateLimitResult> {
  const max = options?.max ?? config.writeRateLimitMax;
  const windowMs = options?.windowMs ?? config.writeRateLimitWindowMs;
  const keyHash = hashKey(`${bucket}:${clientKey}`);
  const now = Date.now();
  const windowStartMs = Math.floor(now / windowMs) * windowMs;
  const windowStart = new Date(windowStartMs);
  const resetAt = new Date(windowStartMs + windowMs);

  await db
    .insert(rateLimits)
    .values({ keyHash, windowStart, count: 0 })
    .onConflictDoNothing();

  // Reset stale window if needed.
  await db
    .update(rateLimits)
    .set({ windowStart, count: 0 })
    .where(and(eq(rateLimits.keyHash, keyHash), lt(rateLimits.windowStart, windowStart)));

  const updated = await db
    .update(rateLimits)
    .set({ count: dsql`${rateLimits.count} + 1` })
    .where(
      and(
        eq(rateLimits.keyHash, keyHash),
        eq(rateLimits.windowStart, windowStart),
        lt(rateLimits.count, max),
      ),
    )
    .returning({ count: rateLimits.count });

  if (updated.length === 0) {
    return { ok: false, remaining: 0, resetAt };
  }

  return {
    ok: true,
    remaining: Math.max(0, max - updated[0].count),
    resetAt,
  };
}

export function clientKeyFromRequest(request: Request): string {
  return clientIpFromHeaders(request.headers);
}

export function clientKeyFromHeaders(headers: {
  get(name: string): string | null;
}): string {
  return clientIpFromHeaders(headers);
}

export { clientIpFromHeaders };
