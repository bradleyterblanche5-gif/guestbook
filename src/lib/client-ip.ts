type HeaderReader = { get(name: string): string | null };

/**
 * Resolve a stable client IP for rate limiting.
 *
 * Prefer platform-trusted headers that requestors cannot set freely
 * (`x-vercel-forwarded-for`, `x-real-ip`). When only `x-forwarded-for` is
 * present, use the *last* hop (closest to our edge) — clients can prepend
 * spoofed addresses. Do not key on User-Agent (trivial bypass).
 */
export function clientIpFromHeaders(headers: HeaderReader): string {
  const vercel = headers
    .get("x-vercel-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  if (vercel) return vercel;

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1]!;
  }

  return "unknown";
}
