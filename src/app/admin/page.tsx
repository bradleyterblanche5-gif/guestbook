import type { Metadata } from "next";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { RangeTabs } from "@/components/admin/RangeTabs";
import { StatCard } from "@/components/admin/StatCard";
import {
  getMetricTrend,
  getStatsSummary,
  parseRange,
} from "@/lib/analytics";
import { firstParam, loadAdminGate } from "@/lib/admin-page";
import { LAUNCH_BASELINE } from "@/lib/launch-baseline";
import { ANALYTICS_TZ, rangeBounds } from "@/lib/melbourne";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin · Overview",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminOverviewPage({ searchParams }: Props) {
  const gate = await loadAdminGate();
  const sp = await searchParams;
  const error = firstParam(sp.error);

  if (!gate.authenticated) {
    return <AdminLogin error={error} />;
  }

  const range = parseRange(firstParam(sp.range));
  const bounds = rangeBounds(range);
  const [stats, visitTrend] = await Promise.all([
    getStatsSummary(range),
    getMetricTrend("page_views", range),
  ]);

  const b = stats.buckets;

  return (
    <AdminShell
      path="/admin"
      pendingCount={gate.pendingCount}
      latestPendingAt={gate.latestPendingAt}
      csrf={gate.session.csrf ?? ""}
      error={error}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="brand-mark text-2xl">Overview</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {bounds.label} · timezone {ANALYTICS_TZ}. Counters are recorded
            aggregates, not estimates. UA crawler labels are likely
            classification only.
          </p>
        </div>
        <RangeTabs basePath="/admin" current={range} />
      </div>

      <section className="mt-8">
        <h3 className="text-sm uppercase tracking-[0.14em] text-[var(--muted)]">
          Live counters
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Ordinary visits"
            value={b.ordinaryVisits}
            href={`/admin/activity?range=${range}&type=page_view`}
          />
          <StatCard
            label="Likely crawler traffic"
            value={b.likelyCrawlerTraffic}
            href={`/admin/activity?range=${range}&type=crawler_hit`}
            hint="UA heuristic — not verified agents"
          />
          <StatCard
            label="API reads (non-crawler)"
            value={b.apiRequests}
            href={`/admin/activity?range=${range}&type=api_get`}
          />
          <StatCard
            label="API reads (crawler-like)"
            value={b.apiCrawlerRequests}
            href={`/admin/activity?range=${range}&type=api_get_crawler`}
          />
          <StatCard
            label="Contribution attempts"
            value={b.contributionAttempts}
            href={`/admin/activity?range=${range}&type=contribute_attempt`}
          />
          <StatCard
            label="Accepted → pending"
            value={b.contributionAccepted}
            href="/admin/contributions?tab=pending"
          />
          <StatCard
            label="Rejected submissions"
            value={b.contributionRejected}
            href={`/admin/activity?range=${range}&type=contribute_reject`}
          />
          <StatCard
            label="Approved"
            value={b.approved}
            href="/admin/contributions?tab=approved"
          />
          <StatCard
            label="Withdrawn"
            value={b.withdrawn}
            href="/admin/contributions?tab=rejected"
          />
          <StatCard
            label="Pending queue"
            value={gate.counts.pending}
            href="/admin/contributions?tab=pending"
          />
          <StatCard
            label="Rejected entries"
            value={gate.counts.rejected}
            href="/admin/contributions?tab=rejected"
          />
          <StatCard
            label="Attempt → accept"
            value={
              b.conversionRatePct === null ? "—" : `${b.conversionRatePct}%`
            }
            hint="Only where attempts are measurable"
          />
        </div>
      </section>

      {visitTrend.length > 1 && (
        <section className="mt-10">
          <h3 className="brand-mark text-xl">Visit trend</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Shown only when multiple real history days exist — no invented
            zeros.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            {visitTrend.map((row) => (
              <li
                key={row.day}
                className="border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
              >
                <span className="text-[var(--muted)]">{row.day}</span>
                <div className="brand-mark text-xl tabular-nums">{row.count}</div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10 admin-baseline">
        <h3 className="brand-mark text-xl">{LAUNCH_BASELINE.label}</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Snapshot for {LAUNCH_BASELINE.day} ({LAUNCH_BASELINE.timezone}).
          Historical aggregate reference only — not verified organic traffic.
          Not event-level history. Separate from live counters above.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <BaselineStat
            label="Ordinary visits"
            value={LAUNCH_BASELINE.ordinaryVisits}
          />
          <BaselineStat
            label="Likely crawlers"
            value={LAUNCH_BASELINE.likelyCrawlerHits}
          />
          <BaselineStat
            label="API + crawler API"
            value={`${LAUNCH_BASELINE.apiRequests}+${LAUNCH_BASELINE.apiCrawlerRequests}`}
          />
          <BaselineStat
            label="Attempts / accept / reject"
            value={`${LAUNCH_BASELINE.contributionAttempts}/${LAUNCH_BASELINE.contributionAccepted}/${LAUNCH_BASELINE.contributionRejected}`}
          />
          <BaselineStat
            label="Approved / withdrawn"
            value={`${LAUNCH_BASELINE.approved}/${LAUNCH_BASELINE.withdrawn}`}
          />
          <BaselineStat
            label="Published EOD"
            value={LAUNCH_BASELINE.publishedAtEndOfDay}
          />
        </div>
      </section>
    </AdminShell>
  );
}

function BaselineStat({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="border border-dashed border-[var(--border)] px-3 py-2">
      <div className="text-[var(--muted)]">{label}</div>
      <div className="brand-mark text-lg tabular-nums">{value}</div>
    </div>
  );
}
