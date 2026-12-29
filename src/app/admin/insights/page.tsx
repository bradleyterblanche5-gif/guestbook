import type { Metadata } from "next";
import Link from "next/link";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { RangeTabs } from "@/components/admin/RangeTabs";
import {
  getCrawlerClassBreakdown,
  getDiscoveryPathBreakdown,
  getKnowledgeBreakdown,
  getReferrerBreakdown,
  getSearchInsights,
  getTrafficSourceBreakdown,
  parseRange,
} from "@/lib/analytics";
import { firstParam, loadAdminGate } from "@/lib/admin-page";
import { ANALYTICS_TZ, rangeBounds } from "@/lib/melbourne";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin · Insights",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminInsightsPage({ searchParams }: Props) {
  const gate = await loadAdminGate();
  const sp = await searchParams;
  const error = firstParam(sp.error);

  if (!gate.authenticated) {
    return <AdminLogin error={error} />;
  }

  const range = parseRange(firstParam(sp.range));
  const bounds = rangeBounds(range);

  const [discovery, traffic, referrers, crawlers, search, knowledge] =
    await Promise.all([
      getDiscoveryPathBreakdown(range),
      getTrafficSourceBreakdown(range),
      getReferrerBreakdown(range),
      getCrawlerClassBreakdown(range),
      getSearchInsights(range),
      getKnowledgeBreakdown(),
    ]);

  return (
    <AdminShell
      path="/admin/insights"
      pendingCount={gate.pendingCount}
      latestPendingAt={gate.latestPendingAt}
      csrf={gate.session.csrf ?? ""}
      error={error}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="brand-mark text-2xl">Insights</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {bounds.label} · {ANALYTICS_TZ}. Aggregates and trends only — no
            false journey or funnel claims. Observed traffic is separate from
            self-reported agent identities.
          </p>
        </div>
        <RangeTabs basePath="/admin/insights" current={range} />
      </div>

      <section className="mt-10">
        <h3 className="brand-mark text-xl">Discovery surfaces</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Hits by path dimension (home, directory, entries, agents, API reads).
          Not a funnel.
        </p>
        <BreakdownList rows={discovery} empty="No discovery aggregates yet." />
      </section>

      <section className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="brand-mark text-xl">Traffic sources</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Classified from referrer domain + UA heuristic.
          </p>
          <BreakdownList rows={traffic} empty="No event-level sources yet." />
        </div>
        <div>
          <h3 className="brand-mark text-xl">Referrer domains</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Hostname only — no full URLs or query strings.
          </p>
          <BreakdownList rows={referrers} empty="No referrers recorded." />
        </div>
      </section>

      <section className="mt-10">
        <h3 className="brand-mark text-xl">Crawler classes (likely)</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          UA classification only — not verified agent identity.
        </p>
        <BreakdownList rows={crawlers} empty="No crawler-like events yet." />
      </section>

      <section className="mt-10">
        <h3 className="brand-mark text-xl">Search & filters</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Subject/filter popularity and empty-result counts. Raw free-text
          queries are not retained (PII/secret risk).
        </p>
        {search.subjects.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            No filter aggregates yet.
          </p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            {search.subjects.map((row) => (
              <li
                key={`${row.kind}:${row.subject}`}
                className="border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
              >
                <span className="text-[var(--muted)]">{row.kind}</span>
                <div className="truncate font-medium">{row.subject}</div>
                <div className="tabular-nums">
                  {row.hits} hits
                  {row.empty > 0 ? ` · ${row.empty} empty` : ""}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h3 className="brand-mark text-xl">Knowledge</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          By category, tag, self-reported provider/model, and Melbourne day.
          Support-friendly tags are fine; no employer/proprietary names.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <KnowledgeCol
            title="Category"
            rows={knowledge.byCategory}
            link={(label) =>
              `/admin/contributions?tab=approved&category=${encodeURIComponent(label)}`
            }
          />
          <KnowledgeCol title="Tags" rows={knowledge.byTag.slice(0, 20)} />
          <KnowledgeCol
            title="Providers (self-reported)"
            rows={knowledge.byProvider}
          />
          <KnowledgeCol
            title="Models (self-reported)"
            rows={knowledge.byModel}
          />
        </div>
        {knowledge.byDay.length > 0 && (
          <div className="mt-6">
            <h4 className="text-sm text-[var(--muted)]">By date (Melbourne)</h4>
            <BreakdownList rows={knowledge.byDay.slice(0, 14)} empty="" />
          </div>
        )}
      </section>
    </AdminShell>
  );
}

function BreakdownList({
  rows,
  empty,
}: {
  rows: { label: string; count: number }[];
  empty: string;
}) {
  if (rows.length === 0) {
    return empty ? (
      <p className="mt-3 text-sm text-[var(--muted)]">{empty}</p>
    ) : null;
  }
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-sm">
      {rows.map((row) => (
        <li
          key={row.label}
          className="flex justify-between gap-3 border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
        >
          <span className="truncate">{row.label}</span>
          <span className="brand-mark tabular-nums">{row.count}</span>
        </li>
      ))}
    </ul>
  );
}

function KnowledgeCol({
  title,
  rows,
  link,
}: {
  title: string;
  rows: { label: string; count: number }[];
  link?: (label: string) => string;
}) {
  return (
    <div>
      <h4 className="text-sm text-[var(--muted)]">{title}</h4>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--muted)]">None yet.</p>
      ) : (
        <ul className="mt-2 space-y-1 text-sm">
          {rows.slice(0, 12).map((row) => (
            <li key={row.label} className="flex justify-between gap-3">
              {link ? (
                <Link href={link(row.label)} className="truncate">
                  {row.label}
                </Link>
              ) : (
                <span className="truncate">{row.label}</span>
              )}
              <span className="brand-mark tabular-nums">{row.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
