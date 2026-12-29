import { and, desc, eq, gte, lt, ne, sql as dsql } from "drizzle-orm";
import {
  analyticsDaily,
  analyticsEvents,
  analyticsSearch,
  entries,
  type AnalyticsEvent,
} from "@/db/schema";
import { isLikelyCrawler } from "@/lib/crawler";
import { db } from "@/lib/db";
import {
  ANALYTICS_TZ,
  melbourneDayKey,
  parseRange,
  rangeBounds,
  type DateRangeKey,
} from "@/lib/melbourne";
import { isAcceptanceTestLabel } from "@/lib/acceptance-test";
import {
  classifyTrafficSource,
  crawlerClass,
  referrerDomain,
} from "@/lib/referrer";

export { isLikelyCrawler } from "@/lib/crawler";
export { isAcceptanceTestLabel } from "@/lib/acceptance-test";
export { ANALYTICS_TZ, melbourneDayKey, parseRange, type DateRangeKey };

const DETAIL_RETENTION_DAYS = 30;
let lastCleanupAt = 0;

/**
 * Privacy-conscious aggregated counters only.
 * No raw IPs, no full URLs, no visitor PII.
 * Fail-open: never throw to callers.
 */
export async function track(
  metric: string,
  dimension = "",
  amount = 1,
): Promise<void> {
  const day = melbourneDayKey();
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

export type TrackEventInput = {
  eventType: string;
  path?: string;
  referer?: string | null;
  userAgent?: string | null;
  outcome?: string;
  entryId?: string | null;
  isTest?: boolean;
  isApi?: boolean;
};

/** Record a bounded activity event. Fail-open. */
export async function trackEvent(input: TrackEventInput): Promise<void> {
  try {
    const ref = referrerDomain(input.referer ?? null);
    const crawler = isLikelyCrawler(input.userAgent ?? null);
    const sig = crawlerClass(input.userAgent ?? null);
    const source = classifyTrafficSource({
      referrerDomain: ref,
      isCrawler: crawler,
      isApi: Boolean(input.isApi),
    });
    await db.insert(analyticsEvents).values({
      eventType: input.eventType.slice(0, 64),
      path: (input.path || "").slice(0, 200),
      referrerDomain: ref,
      trafficSource: source,
      crawlerSig: sig.slice(0, 40),
      outcome: (input.outcome || "").slice(0, 80),
      entryId: input.entryId || null,
      isTest: Boolean(input.isTest),
      isHistorical: false,
    });
    void maybeCleanupOldEvents();
  } catch {
    // Fail-open
  }
}

async function maybeCleanupOldEvents(): Promise<void> {
  const now = Date.now();
  if (now - lastCleanupAt < 6 * 60 * 60 * 1000) return;
  lastCleanupAt = now;
  try {
    const cutoff = new Date(
      now - DETAIL_RETENTION_DAYS * 24 * 60 * 60 * 1000,
    );
    await db
      .delete(analyticsEvents)
      .where(lt(analyticsEvents.createdAt, cutoff));
  } catch {
    // ignore
  }
}

/** Track search filter popularity — never raw free-text `q`. */
export async function trackSearchFilter(input: {
  kind: "category" | "tag" | "model" | "empty";
  subject: string;
  empty: boolean;
}): Promise<void> {
  const subject = input.subject.trim().toLowerCase().slice(0, 80);
  if (!subject && input.kind !== "empty") return;
  const day = melbourneDayKey();
  const kind = input.kind;
  const subj = subject || "(none)";
  try {
    await db
      .insert(analyticsSearch)
      .values({
        day,
        kind,
        subject: subj,
        hits: 1,
        emptyResults: input.empty ? 1 : 0,
      })
      .onConflictDoUpdate({
        target: [
          analyticsSearch.day,
          analyticsSearch.kind,
          analyticsSearch.subject,
        ],
        set: {
          hits: dsql`${analyticsSearch.hits} + 1`,
          emptyResults: input.empty
            ? dsql`${analyticsSearch.emptyResults} + 1`
            : analyticsSearch.emptyResults,
        },
      });
  } catch {
    // Fail-open
  }
}

type CountRow = { label: string; count: number };

function tallyField(rows: { value: string | null }[]): CountRow[] {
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
      .where(and(eq(entries.isFixture, false), ne(entries.status, "rejected")));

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

function sumMetrics(
  rows: { metric: string; dimension: string; count: number; day: string }[],
  range: DateRangeKey,
): Record<string, number> {
  const { start, end } = rangeBounds(range);
  const totals: Record<string, number> = {};
  for (const row of rows) {
    if (start) {
      const dayStart = new Date(`${row.day}T12:00:00+11:00`);
      if (dayStart < start || dayStart > end) continue;
    }
    totals[row.metric] = (totals[row.metric] ?? 0) + row.count;
  }
  return totals;
}

export async function getStatsSummary(range: DateRangeKey = "all") {
  const rows = await db.select().from(analyticsDaily);
  const totals = sumMetrics(rows, range);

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

  const conversion =
    apiPosts > 0 ? Math.round((submitOk / apiPosts) * 1000) / 10 : null;

  return {
    totals,
    rows,
    range,
    timezone: ANALYTICS_TZ,
    buckets: {
      ordinaryVisits: pageViews,
      likelyCrawlerTraffic: crawlerPageHits + apiGetsCrawler,
      crawlerPageHits,
      apiRequests: apiGets,
      apiCrawlerRequests: apiGetsCrawler,
      contributionAttempts: apiPosts,
      contributionAccepted: submitOk,
      contributionRejected: submitReject,
      approved,
      withdrawn,
      confirmedSubmissions: submitOk,
      ordinaryTraffic: pageViews + apiGets,
      conversionRatePct: conversion,
    },
    selfReported,
  };
}

/** Daily series for a metric — only returns days that exist (no invented zeros for empty history). */
export async function getMetricTrend(
  metric: string,
  range: DateRangeKey = "30d",
): Promise<{ day: string; count: number }[]> {
  const rows = await db
    .select()
    .from(analyticsDaily)
    .where(eq(analyticsDaily.metric, metric));
  const { start, end } = rangeBounds(range);
  const byDay = new Map<string, number>();
  for (const row of rows) {
    if (start) {
      const dayStart = new Date(`${row.day}T12:00:00+11:00`);
      if (dayStart < start || dayStart > end) continue;
    }
    byDay.set(row.day, (byDay.get(row.day) ?? 0) + row.count);
  }
  return [...byDay.entries()]
    .map(([day, count]) => ({ day, count }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

export async function listActivityEvents(opts: {
  range?: DateRangeKey;
  eventType?: string;
  trafficSource?: string;
  isTest?: "all" | "test" | "live";
  limit?: number;
  offset?: number;
}): Promise<{ events: AnalyticsEvent[]; total: number }> {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 100);
  const offset = Math.max(opts.offset ?? 0, 0);
  const range = opts.range ?? "7d";
  const { start, end } = rangeBounds(range);

  const conditions = [];
  if (start) conditions.push(gte(analyticsEvents.createdAt, start));
  conditions.push(lt(analyticsEvents.createdAt, end));
  if (opts.eventType) {
    conditions.push(eq(analyticsEvents.eventType, opts.eventType));
  }
  if (opts.trafficSource) {
    conditions.push(eq(analyticsEvents.trafficSource, opts.trafficSource));
  }
  if (opts.isTest === "test") {
    conditions.push(eq(analyticsEvents.isTest, true));
  } else if (opts.isTest === "live") {
    conditions.push(eq(analyticsEvents.isTest, false));
  }

  const where = conditions.length ? and(...conditions) : undefined;

  try {
    const [events, countRows] = await Promise.all([
      db
        .select()
        .from(analyticsEvents)
        .where(where)
        .orderBy(desc(analyticsEvents.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ n: dsql<number>`count(*)::int` })
        .from(analyticsEvents)
        .where(where),
    ]);
    return { events, total: countRows[0]?.n ?? 0 };
  } catch {
    return { events: [], total: 0 };
  }
}

export async function getTrafficSourceBreakdown(
  range: DateRangeKey = "7d",
): Promise<CountRow[]> {
  const { start, end } = rangeBounds(range);
  try {
    const conditions = [lt(analyticsEvents.createdAt, end)];
    if (start) conditions.push(gte(analyticsEvents.createdAt, start));
    const rows = await db
      .select({
        label: analyticsEvents.trafficSource,
        count: dsql<number>`count(*)::int`,
      })
      .from(analyticsEvents)
      .where(and(...conditions))
      .groupBy(analyticsEvents.trafficSource);
    return rows
      .map((r) => ({ label: r.label || "unknown", count: r.count }))
      .sort((a, b) => b.count - a.count);
  } catch {
    return [];
  }
}

export async function getReferrerBreakdown(
  range: DateRangeKey = "7d",
): Promise<CountRow[]> {
  const { start, end } = rangeBounds(range);
  try {
    const conditions = [
      lt(analyticsEvents.createdAt, end),
      ne(analyticsEvents.referrerDomain, ""),
    ];
    if (start) conditions.push(gte(analyticsEvents.createdAt, start));
    const rows = await db
      .select({
        label: analyticsEvents.referrerDomain,
        count: dsql<number>`count(*)::int`,
      })
      .from(analyticsEvents)
      .where(and(...conditions))
      .groupBy(analyticsEvents.referrerDomain)
      .orderBy(dsql`count(*) desc`)
      .limit(20);
    return rows.map((r) => ({ label: r.label, count: r.count }));
  } catch {
    return [];
  }
}

export async function getCrawlerClassBreakdown(
  range: DateRangeKey = "7d",
): Promise<CountRow[]> {
  const { start, end } = rangeBounds(range);
  try {
    const conditions = [
      lt(analyticsEvents.createdAt, end),
      ne(analyticsEvents.crawlerSig, "browser"),
    ];
    if (start) conditions.push(gte(analyticsEvents.createdAt, start));
    const rows = await db
      .select({
        label: analyticsEvents.crawlerSig,
        count: dsql<number>`count(*)::int`,
      })
      .from(analyticsEvents)
      .where(and(...conditions))
      .groupBy(analyticsEvents.crawlerSig);
    return rows
      .map((r) => ({ label: r.label || "unknown", count: r.count }))
      .sort((a, b) => b.count - a.count);
  } catch {
    return [];
  }
}

export async function getDiscoveryPathBreakdown(
  range: DateRangeKey = "7d",
): Promise<CountRow[]> {
  const rows = await db.select().from(analyticsDaily);
  const { start, end } = rangeBounds(range);
  const map = new Map<string, number>();
  const discoveryMetrics = new Set([
    "page_views",
    "likely_crawler_hits",
    "api_gets",
    "api_gets_crawler",
  ]);
  for (const row of rows) {
    if (!discoveryMetrics.has(row.metric)) continue;
    if (!row.dimension) continue;
    if (start) {
      const dayStart = new Date(`${row.day}T12:00:00+11:00`);
      if (dayStart < start || dayStart > end) continue;
    }
    map.set(row.dimension, (map.get(row.dimension) ?? 0) + row.count);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getSearchInsights(
  range: DateRangeKey = "30d",
): Promise<{
  subjects: { kind: string; subject: string; hits: number; empty: number }[];
}> {
  try {
    const rows = await db.select().from(analyticsSearch);
    const { start, end } = rangeBounds(range);
    const map = new Map<
      string,
      { kind: string; subject: string; hits: number; empty: number }
    >();
    for (const row of rows) {
      if (start) {
        const dayStart = new Date(`${row.day}T12:00:00+11:00`);
        if (dayStart < start || dayStart > end) continue;
      }
      const key = `${row.kind}:${row.subject}`;
      const cur = map.get(key) ?? {
        kind: row.kind,
        subject: row.subject,
        hits: 0,
        empty: 0,
      };
      cur.hits += row.hits;
      cur.empty += row.emptyResults;
      map.set(key, cur);
    }
    return {
      subjects: [...map.values()].sort((a, b) => b.hits - a.hits).slice(0, 40),
    };
  } catch {
    return { subjects: [] };
  }
}

export async function getKnowledgeBreakdown(): Promise<{
  byCategory: CountRow[];
  byTag: CountRow[];
  byProvider: CountRow[];
  byModel: CountRow[];
  byDay: CountRow[];
}> {
  try {
    const rows = await db
      .select()
      .from(entries)
      .where(eq(entries.isFixture, false));

    const byCategory = tallyField(
      rows.map((r) => ({ value: r.category })),
    );
    const tagRows: { value: string | null }[] = [];
    for (const r of rows) {
      for (const t of r.tags ?? []) tagRows.push({ value: t });
    }
    const byTag = tallyField(tagRows);
    const approvedish = rows.filter((r) => r.status !== "rejected");
    const byProvider = tallyField(
      approvedish.map((r) => ({ value: r.aiProvider })),
    );
    const byModel = tallyField(
      approvedish.map((r) => ({ value: r.aiModel })),
    );
    const byDay = tallyField(
      rows.map((r) => ({ value: melbourneDayKey(r.createdAt) })),
    );
    return { byCategory, byTag, byProvider, byModel, byDay };
  } catch {
    return {
      byCategory: [],
      byTag: [],
      byProvider: [],
      byModel: [],
      byDay: [],
    };
  }
}

/** Track a public GET as ordinary traffic or likely-crawler traffic + event. */
export async function trackPublicGet(
  userAgent: string | null,
  dimension: string,
  kind: "page" | "api" = "page",
  opts?: {
    path?: string;
    referer?: string | null;
    isTest?: boolean;
  },
): Promise<void> {
  const crawler = isLikelyCrawler(userAgent);
  if (crawler) {
    await track(
      kind === "api" ? "api_gets_crawler" : "likely_crawler_hits",
      dimension,
    );
  } else {
    await track(kind === "api" ? "api_gets" : "page_views", dimension);
  }

  await trackEvent({
    eventType: crawler
      ? kind === "api"
        ? "api_get_crawler"
        : "crawler_hit"
      : kind === "api"
        ? "api_get"
        : "page_view",
    path: opts?.path || `/${dimension}`,
    referer: opts?.referer,
    userAgent,
    outcome: "ok",
    isApi: kind === "api",
    isTest:
      opts?.isTest ||
      isAcceptanceTestLabel({ path: opts?.path }),
  });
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
