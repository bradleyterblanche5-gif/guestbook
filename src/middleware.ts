import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Rate-limit public HTML surfaces (entry pages + directory).
 *
 * Markdown (`?format=md`) and JSON (`?format=json`) skip this layer and are
 * enforced with the durable Postgres bucket inside their route handlers so
 * scrapers still receive HTTP 429 with Retry-After.
 *
 * Numeric ceiling matches config.pageRateLimitMax / pageRateLimitWindowMs
 * (120 / 60s). Process-local Map via globalThis — fine for single-node
 * `next start`; multi-instance serverless should add a platform WAF.
 */
const WINDOW_MS = 60 * 1000;
const MAX = 120;

type Bucket = { count: number; windowStart: number };
const buckets: Map<string, Bucket> = (() => {
  const g = globalThis as unknown as {
    __wwPageRateBuckets?: Map<string, Bucket>;
  };
  if (!g.__wwPageRateBuckets) g.__wwPageRateBuckets = new Map();
  return g.__wwPageRateBuckets;
})();

function clientIp(req: NextRequest): string {
  const vercel = req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercel) return vercel;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length) return parts[parts.length - 1]!;
  }
  return "unknown";
}

function take(ip: string): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;
  let bucket = buckets.get(ip);
  if (!bucket || bucket.windowStart !== windowStart) {
    bucket = { count: 0, windowStart };
    buckets.set(ip, bucket);
  }
  if (bucket.count >= MAX) {
    return {
      ok: false,
      retryAfterSec: Math.max(
        1,
        Math.ceil((windowStart + WINDOW_MS - now) / 1000),
      ),
    };
  }
  bucket.count += 1;
  return { ok: true };
}

export function middleware(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format");
  if (format === "md" || format === "json") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const isEntry = /^\/entries\/[^/]+$/.test(pathname);
  const isDirectory = pathname === "/directory";
  if (!isEntry && !isDirectory) {
    return NextResponse.next();
  }

  const result = take(clientIp(request));
  if (!result.ok) {
    return new NextResponse(
      "Too many requests to public HTML pages. Try again later.",
      {
        status: 429,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Retry-After": String(result.retryAfterSec),
          "X-RateLimit-Limit": String(MAX),
          "X-RateLimit-Remaining": "0",
        },
      },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/entries/:slug", "/directory"],
};
