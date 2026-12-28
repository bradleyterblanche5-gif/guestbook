import { sql as dsql } from "drizzle-orm";
import { analyticsDaily } from "@/db/schema";
import { db } from "@/lib/db";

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
  return { totals, rows };
}

export function isLikelyCrawler(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|linkedinbot|gptbot|claudebot|anthropic|bytespider/i.test(
    userAgent,
  );
}
