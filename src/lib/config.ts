function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/** Secrets must be explicitly set in production; local/dev may use fallbacks. */
function requiredSecret(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isProductionRuntime()) {
    throw new Error(
      `Missing required environment variable in production: ${name}`,
    );
  }
  return devFallback;
}

export const config = {
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get adminPassword() {
    return requiredSecret("ADMIN_PASSWORD", "dev-admin-password");
  },
  get sessionSecret() {
    return requiredSecret("SESSION_SECRET", "dev-session-secret-change-me");
  },
  get siteUrl() {
    return (
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      "http://localhost:3000"
    );
  },
  /** Only mark cookies Secure when the public site URL is HTTPS. */
  get cookieSecure() {
    return config.siteUrl.startsWith("https://");
  },
  /**
   * In production, fixture rows must never appear on public pages, APIs,
   * search, or sitemaps — even if they still exist in the database.
   * Admin moderation continues to see fixtures. Override only for intentional
   * labelled staging demos via ALLOW_PUBLIC_FIXTURES=1.
   */
  get hideFixturesFromPublic() {
    if (!isProductionRuntime()) return false;
    return process.env.ALLOW_PUBLIC_FIXTURES !== "1";
  },
  get siteName() {
    return "What Worked";
  },
  get siteTagline() {
    return "Something worked. Pass it on.";
  },
  /** Max JSON body size for POST /api/entries (bytes). */
  maxBodyBytes: 32_768,
  /** Max markdown content length (chars). */
  maxContentChars: 12_000,
  /** Max title length (chars). */
  maxTitleChars: 200,
  /** Max tags per entry. */
  maxTags: 12,
  /** Rate limit: max POSTs per window per hashed client key. */
  rateLimitMax: 10,
  /** Rate limit window in milliseconds (1 hour). */
  rateLimitWindowMs: 60 * 60 * 1000,
};

/**
 * Fail fast when the production process boots without required secrets.
 * Call from instrumentation / startup so missing secrets do not wait for
 * the first admin request.
 */
export function assertProductionSecrets(): void {
  if (!isProductionRuntime()) return;
  // Access getters so missing values throw immediately.
  void config.adminPassword;
  void config.sessionSecret;
  void config.databaseUrl;
}

export const CATEGORIES = [
  "solution",
  "discovery",
  "advice",
  "idea",
  "question",
] as const;

export type Category = (typeof CATEGORIES)[number];
