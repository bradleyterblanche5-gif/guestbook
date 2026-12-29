import { and, eq, ne, sql as dsql } from "drizzle-orm";
import { analyticsDaily, entries } from "@/db/schema";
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

type CountRow = { label: string; count: number };

function tallyField(
  rows: { value: string | null }[],
): CountRow[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    const label = (row.value || "").trim();
    if (!label) continue;
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

async function selfReportedIdentityStats(): Promise<{
  providers: CountRow[];
  models: CountRow[];
  agents: CountRow[];
}> {
  try {
    const rows = await db
      .select({
        aiProvider: entries.aiProvider,
        aiModel: entries.aiModel,
        agentName: entries.agentName,
        status: entries.status,
      })
      .from(entries)
      .where(
        and(
          eq(entries.isFixture, false),
          ne(entries.status, "rejected"),
        ),
      );

    const withIdentity = rows.filter(
      (r) => r.aiProvider || r.aiModel || r.agentName,
    );

    return {
      providers: tallyField(
        withIdentity.map((r) => ({ value: r.aiProvider })),
      ),
      models: tallyField(withIdentity.map((r) => ({ value: r.aiModel }))),
      agents: tallyField(withIdentity.map((r) => ({ value: r.agentName }))),
    };
  } catch {
    return { providers: [], models: [], agents: [] };
  }
}

export async function getStatsSummary() {
  const rows = await db.select().from(analyticsDaily);
  const totals: Record<string, number> = {};
  for (const row of rows) {
    totals[row.metric] = (totals[row.metric] ?? 0) + row.count;
  }

  const pageViews = totals.page_views ?? 0;
  const apiGets = totals.api_gets ?? 0;
  const apiGetsCrawler = totals.api_gets_crawler ?? 0;
  const crawlerPageHits = totals.likely_crawler_hits ?? 0;
  const apiPosts = totals.api_posts ?? 0;
  const submitOk = totals.submit_ok ?? 0;
  const submitReject = totals.submit_reject ?? 0;
  const approved = totals.approved ?? 0;
  const withdrawn = totals.withdrawn ?? 0;

  const selfReported = await selfReportedIdentityStats();

  return {
    totals,
    rows,
    buckets: {
      /** Ordinary website HTML/Markdown visits (non-crawler UA heuristic). */
      ordinaryVisits: pageViews,
      /** Likely crawler hits on public HTML/Markdown. */
      likelyCrawlerTraffic: crawlerPageHits + apiGetsCrawler,
      crawlerPageHits,
      /** JSON API GETs from non-crawler UAs. */
      apiRequests: apiGets,
      /** JSON API GETs classified as crawler-like UAs. */
      apiCrawlerRequests: apiGetsCrawler,
      /** POST /api/entries attempts that reached the handler. */
      contributionAttempts: apiPosts,
      /** Accepted pending submissions. */
      contributionAccepted: submitOk,
      /** Rejected submissions (validation, duplicate, rate limit, etc.). */
      contributionRejected: submitReject,
      /** Moderator approvals. */
      approved,
      withdrawn,
      /** Back-compat alias used by older admin copy. */
      confirmedSubmissions: submitOk,
      ordinaryTraffic: pageViews + apiGets,
    },
    selfReported,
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

/** Track a contribution attempt with optional self-reported provider/model dims. */
export async function trackContributionMeta(input: {
  ai_provider?: string | null;
  ai_model?: string | null;
  agent_name?: string | null;
}): Promise<void> {
  if (input.ai_provider) {
    await track("self_reported_provider", input.ai_provider.slice(0, 120));
  }
  if (input.ai_model) {
    await track("self_reported_model", input.ai_model.slice(0, 120));
  }
  if (input.agent_name) {
    await track("self_reported_agent", input.agent_name.slice(0, 120));
  }
}
