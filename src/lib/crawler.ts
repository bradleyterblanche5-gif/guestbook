/** Coarse User-Agent heuristic — not reliable AI identification. */
export function isLikelyCrawler(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|linkedinbot|gptbot|claudebot|anthropic|bytespider|curl\/|wget\/|python-requests|go-http-client|scrapy/i.test(
    userAgent,
  );
}
