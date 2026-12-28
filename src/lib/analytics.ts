import { sql as dsql } from "drizzle-orm";
import { analyticsDaily } from "@/db/schema";
import { isLikelyCrawler } from "@/lib/crawler";
import { db } from "@/lib/db";

export { isLikelyCrawler } from "@/lib/crawler";

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Privacy-conscious aggregated counters only.
 * No raw IPs, no full URLs, no visitor PII.
 */
export async function track(
  metric: string,
  dimension = "",
  amount = 1,
): Promise<void> {
  const day = todayUtc();
  const dim = dimension.slice(0, 120);
  try {
    await db
      .insert(analyticsDaily)
      .values({ day, metric, dimension: dim, count: amount })
      .onConflictDoUpdate({
        target: [
          analyticsDaily.day,
          analyticsDaily.metric,
          analyticsDaily.dimension,
        ],
        set: { count: dsql`${analyticsDaily.count} + ${amount}` },
      });
  } catch {
    // Analytics must never break the request path.
  }
}

export async function getStatsSummary() {
  const rows = await db.select().from(analyticsDaily);
  const totals: Record<string, number> = {};
  for (const row of rows) {
    totals[row.metric] = (totals[row.metric] ?? 0) + row.count;
  }

  // Explicit buckets — do not invent ratios beyond recorded counters.
  const confirmedSubmissions = totals.submit_ok ?? 0;
  const ordinaryTraffic =
    (totals.page_views ?? 0) + (totals.api_gets ?? 0);
  const likelyCrawlerTraffic =
    (totals.likely_crawler_hits ?? 0) + (totals.api_gets_crawler ?? 0);

  return {
    totals,
    rows,
    buckets: {
      confirmedSubmissions,
      ordinaryTraffic,
      likelyCrawlerTraffic,
    },
  };
}

/** Track a public GET as ordinary traffic or likely-crawler traffic. */
export async function trackPublicGet(
  userAgent: string | null,
  dimension: string,
  kind: "page" | "api" = "page",
): Promise<void> {
  if (isLikelyCrawler(userAgent)) {
    await track(
      kind === "api" ? "api_gets_crawler" : "likely_crawler_hits",
      dimension,
    );
    return;
  }
  await track(kind === "api" ? "api_gets" : "page_views", dimension);
}
