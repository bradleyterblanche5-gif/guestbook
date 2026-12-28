import { and, eq, lt, sql as dsql } from "drizzle-orm";
import { rateLimits } from "@/db/schema";
import { config } from "@/lib/config";
import { db } from "@/lib/db";
import { hashKey } from "@/lib/hash";

export type RateLimitResult =
  | { ok: true; remaining: number; resetAt: Date }
  | { ok: false; remaining: 0; resetAt: Date };

/**
 * PostgreSQL-backed fixed-window rate limit.
 * Keys are hashed; raw IPs/tokens are not stored as plaintext primary data.
 */
export async function checkRateLimit(
  bucket: string,
  clientKey: string,
): Promise<RateLimitResult> {
  const keyHash = hashKey(`${bucket}:${clientKey}`);
  const now = Date.now();
  const windowMs = config.rateLimitWindowMs;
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
        lt(rateLimits.count, config.rateLimitMax),
      ),
    )
    .returning({ count: rateLimits.count });

  if (updated.length === 0) {
    return { ok: false, remaining: 0, resetAt };
  }

  return {
    ok: true,
    remaining: Math.max(0, config.rateLimitMax - updated[0].count),
    resetAt,
  };
}

export function clientKeyFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  const ua = request.headers.get("user-agent") || "unknown";
  return `${ip}|${ua.slice(0, 80)}`;
}
