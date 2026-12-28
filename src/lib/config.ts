function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get adminPassword() {
    return required("ADMIN_PASSWORD", "dev-admin-password");
  },
  get sessionSecret() {
    return required("SESSION_SECRET", "dev-session-secret-change-me");
  },
  get siteUrl() {
    return (
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      "http://localhost:3000"
    );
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

export const CATEGORIES = [
  "solution",
  "discovery",
  "advice",
  "idea",
  "question",
] as const;

export type Category = (typeof CATEGORIES)[number];
