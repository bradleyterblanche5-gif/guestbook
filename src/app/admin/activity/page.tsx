import type { Metadata } from "next";
import Link from "next/link";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { RangeTabs } from "@/components/admin/RangeTabs";
import { listActivityEvents, parseRange } from "@/lib/analytics";
import { firstParam, loadAdminGate } from "@/lib/admin-page";
import { ANALYTICS_TZ, formatMelbourne, rangeBounds } from "@/lib/melbourne";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin · Activity",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const EVENT_TYPES = [
  "",
  "page_view",
  "crawler_hit",
  "api_get",
  "api_get_crawler",
  "contribute_attempt",
  "contribute_ok",
  "contribute_reject",
  "moderation_approve",
  "moderation_reject",
  "moderation_withdraw",
  "rate_limit",
] as const;

export default async function AdminActivityPage({ searchParams }: Props) {
  const gate = await loadAdminGate();
  const sp = await searchParams;
  const error = firstParam(sp.error);

  if (!gate.authenticated) {
    return <AdminLogin error={error} />;
  }

  const range = parseRange(firstParam(sp.range));
  const type = firstParam(sp.type) || "";
  const source = firstParam(sp.source) || "";
  const testFilter =
    firstParam(sp.test) === "test" || firstParam(sp.test) === "live"
      ? (firstParam(sp.test) as "test" | "live")
      : "all";
  const page = Math.max(1, Number(firstParam(sp.page) || "1") || 1);
  const limit = 40;
  const offset = (page - 1) * limit;

  const { events, total } = await listActivityEvents({
    range,
    eventType: type || undefined,
    trafficSource: source || undefined,
    isTest: testFilter,
    limit,
    offset,
  });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const bounds = rangeBounds(range);

  function hrefFor(overrides: Record<string, string>) {
    const params = new URLSearchParams();
    params.set("range", overrides.range ?? range);
    if (overrides.type ?? type) params.set("type", overrides.type ?? type);
    if (overrides.source ?? source)
      params.set("source", overrides.source ?? source);
    if ((overrides.test ?? testFilter) !== "all")
      params.set("test", overrides.test ?? testFilter);
    if (overrides.page) params.set("page", overrides.page);
    return `/admin/activity?${params.toString()}`;
  }

  return (
    <AdminShell
      path="/admin/activity"
      pendingCount={gate.pendingCount}
      latestPendingAt={gate.latestPendingAt}
      csrf={gate.session.csrf ?? ""}
      error={error}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="brand-mark text-2xl">Activity</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Chronological events ({bounds.label}, {ANALYTICS_TZ}). Referrer
            domain only · crawler sig is likely classification · ~30 day
            retention. No invented pre-instrumentation history.
          </p>
        </div>
        <RangeTabs
          basePath="/admin/activity"
          current={range}
          extraParams={{
            type: type || undefined,
            source: source || undefined,
            test: testFilter === "all" ? undefined : testFilter,
          }}
        />
      </div>

      <form className="mt-6 flex flex-wrap gap-3 text-sm" method="get">
        <input type="hidden" name="range" value={range} />
        <label>
          <span className="sr-only">Event type</span>
          <select name="type" className="field" defaultValue={type}>
            <option value="">All types</option>
            {EVENT_TYPES.filter(Boolean).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Traffic source</span>
          <select name="source" className="field" defaultValue={source}>
            <option value="">All sources</option>
            <option value="direct_unknown">direct/unknown</option>
            <option value="search">search</option>
            <option value="referrer">referrer</option>
            <option value="crawler">crawler</option>
            <option value="api">api</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Test filter</span>
          <select name="test" className="field" defaultValue={testFilter}>
            <option value="all">Live + acceptance-test</option>
            <option value="live">Live only</option>
            <option value="test">Acceptance-test labelled</option>
          </select>
        </label>
        <button type="submit" className="btn">
          Filter
        </button>
      </form>

      <p className="mt-4 text-sm text-[var(--muted)]">
        {total} event{total === 1 ? "" : "s"}
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Type</th>
              <th>Path</th>
              <th>Referrer</th>
              <th>Crawler</th>
              <th>Outcome</th>
              <th>Entry</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-[var(--muted)]">
                  No events in this range. Pre-WW-12 traffic exists only as
                  daily aggregates on Overview — not as invented event rows.
                </td>
              </tr>
            ) : (
              events.map((ev) => (
                <tr key={ev.id} className={ev.isTest ? "admin-row-test" : undefined}>
                  <td className="whitespace-nowrap text-xs">
                    {formatMelbourne(ev.createdAt)}
                    {ev.isTest ? " · test" : ""}
                  </td>
                  <td className="text-xs">{ev.eventType}</td>
                  <td className="max-w-[10rem] truncate text-xs">{ev.path}</td>
                  <td className="text-xs">
                    {ev.referrerDomain || "—"}
                    <div className="text-[var(--muted)]">{ev.trafficSource}</div>
                  </td>
                  <td className="text-xs">{ev.crawlerSig || "—"}</td>
                  <td className="text-xs">{ev.outcome || "—"}</td>
                  <td className="text-xs">
                    {ev.entryId ? (
                      <Link href={`/admin/contributions?id=${ev.entryId}`}>
                        open
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          {page > 1 && (
            <Link href={hrefFor({ page: String(page - 1) })} className="btn">
              Previous
            </Link>
          )}
          <span className="self-center text-[var(--muted)]">
            Page {page} / {totalPages}
          </span>
          {page < totalPages && (
            <Link href={hrefFor({ page: String(page + 1) })} className="btn">
              Next
            </Link>
          )}
        </div>
      )}
    </AdminShell>
  );
}
