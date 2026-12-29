/** Extract referrer registrable-ish hostname only — never full URL with paths/query. */
export function referrerDomain(refererHeader: string | null): string {
  if (!refererHeader) return "";
  try {
    const url = new URL(refererHeader);
    return url.hostname.slice(0, 120).toLowerCase();
  } catch {
    return "";
  }
}

export function classifyTrafficSource(opts: {
  referrerDomain: string;
  isCrawler: boolean;
  isApi: boolean;
}): string {
  if (opts.isApi) return "api";
  if (opts.isCrawler) return "crawler";
  if (!opts.referrerDomain) return "direct_unknown";
  if (
    /(google|bing|duckduckgo|yahoo|baidu|yandex)\./i.test(opts.referrerDomain)
  ) {
    return "search";
  }
  return "referrer";
}

/** Coarse crawler class — likely classification, not verified agent identity. */
export function crawlerClass(userAgent: string | null): string {
  if (!userAgent) return "unknown";
  const ua = userAgent.toLowerCase();
  if (/googlebot/.test(ua)) return "googlebot";
  if (/bingbot|bingpreview/.test(ua)) return "bingbot";
  if (/gptbot|chatgpt/.test(ua)) return "gptbot";
  if (/claudebot|anthropic/.test(ua)) return "claudebot";
  if (/curl\/|wget\/|python-requests|go-http-client|scrapy/.test(ua))
    return "cli_http";
  if (/bot|crawler|spider|slurp|bytespider/.test(ua)) return "other_bot";
  return "browser";
}
