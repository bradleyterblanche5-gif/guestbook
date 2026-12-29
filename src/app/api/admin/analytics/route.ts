import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getStatsSummary, listActivityEvents, parseRange } from "@/lib/analytics";

export const dynamic = "force-dynamic";

/**
 * Detailed admin analytics JSON — session required.
 * Unauthenticated callers receive 401 (no data leak).
 */
export async function GET(request: Request) {
  const { authenticated } = await getAdminSession();
  if (!authenticated) {
    return NextResponse.json(
      { error: "unauthorized", message: "Admin session required" },
      { status: 401 },
    );
  }

  const url = new URL(request.url);
  const range = parseRange(url.searchParams.get("range") || undefined);
  const [stats, activity] = await Promise.all([
    getStatsSummary(range),
    listActivityEvents({ range, limit: 20 }),
  ]);

  return NextResponse.json({
    timezone: stats.timezone,
    range: stats.range,
    buckets: stats.buckets,
    activitySample: activity.events.map((e) => ({
      id: e.id,
      createdAt: e.createdAt,
      eventType: e.eventType,
      path: e.path,
      referrerDomain: e.referrerDomain,
      trafficSource: e.trafficSource,
      crawlerSig: e.crawlerSig,
      outcome: e.outcome,
      isTest: e.isTest,
    })),
    activityTotal: activity.total,
  });
}
