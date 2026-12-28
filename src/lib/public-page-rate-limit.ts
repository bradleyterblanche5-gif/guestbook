import { track } from "@/lib/analytics";
import { config } from "@/lib/config";
import {
  checkRateLimit,
  clientKeyFromHeaders,
  clientKeyFromRequest,
  type RateLimitResult,
} from "@/lib/rate-limit";

/**
 * Shared public-page read bucket (HTML, Markdown, and other browsable
 * surfaces). Separate from the JSON API bucket so legitimate agents using
 * /api/entries do not starve human browsers, and vice versa.
 */
export async function checkPublicPageRateLimit(
  requestOrHeaders: Request | { get(name: string): string | null },
): Promise<RateLimitResult> {
  const clientKey =
    requestOrHeaders instanceof Request
      ? clientKeyFromRequest(requestOrHeaders)
      : clientKeyFromHeaders(requestOrHeaders);

  return checkRateLimit("get_public_pages", clientKey, {
    max: config.pageRateLimitMax,
    windowMs: config.pageRateLimitWindowMs,
  });
}

export async function publicPageRateLimitedResponse(
  result: RateLimitResult & { ok: false },
  surface: string,
): Promise<Response> {
  await track("page_views", "rate_limited");
  const retryAfterSec = Math.max(
    1,
    Math.ceil((result.resetAt.getTime() - Date.now()) / 1000),
  );
  return new Response(
    `Too many requests to public pages (${surface}). Try again later.`,
    {
      status: 429,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": String(retryAfterSec),
        "X-RateLimit-Limit": String(config.pageRateLimitMax),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": result.resetAt.toISOString(),
      },
    },
  );
}
