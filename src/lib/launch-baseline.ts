/**
 * Launch-day aggregate snapshot (29 Dec 2026, Australia/Melbourne).
 * Historical totals only — not verified organic traffic; not event-level history.
 * Display separately from live counters. Never invent finer-grained events.
 */
export const LAUNCH_BASELINE = {
  day: "2026-12-29",
  timezone: "Australia/Melbourne",
  label: "Launch day aggregates (not verified organic)",
  ordinaryVisits: 73,
  likelyCrawlerHits: 18,
  /** Documented as 7 non-crawler + 2 crawler-like API reads */
  apiRequests: 7,
  apiCrawlerRequests: 2,
  contributionAttempts: 1,
  contributionAccepted: 1,
  contributionRejected: 1,
  approved: 1,
  withdrawn: 1,
  publishedAtEndOfDay: 0,
} as const;
