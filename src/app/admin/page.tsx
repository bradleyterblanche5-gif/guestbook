import type { Metadata } from "next";
import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { getStatsSummary } from "@/lib/analytics";
import {
  countByStatus,
  displayTitle,
  listApproved,
  listPending,
} from "@/lib/entries";
import { logoutAction, moderateAction } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AdminPage({ searchParams }: Props) {
  const { authenticated, csrf } = await getAdminSession();
  const sp = await searchParams;
  const error = Array.isArray(sp.error) ? sp.error[0] : sp.error;

  if (!authenticated) {
    return (
      <div className="site-shell max-w-md py-16">
        <h1 className="brand-mark text-4xl">Moderation</h1>
        <p className="mt-2 text-[var(--muted)]">
          Sign in with the shared admin password from the environment.
        </p>
        {error === "invalid" && (
          <p className="mt-3 text-[var(--danger)]">Invalid password.</p>
        )}
        {error === "rate" && (
          <p className="mt-3 text-[var(--danger)]">
            Too many sign-in attempts. Try again later.
          </p>
        )}
        <form action="/admin/login" className="mt-6 space-y-4" method="post">
          <label className="block text-sm">
            <span className="mb-1 block text-[var(--muted)]">Password</span>
            <input
              className="field"
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Sign in
          </button>
        </form>
      </div>
    );
  }

  const [pending, approved, counts, stats] = await Promise.all([
    listPending(),
    listApproved(20),
    countByStatus(),
    getStatsSummary(),
  ]);

  return (
    <div className="site-shell py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="brand-mark text-4xl">Moderation dashboard</h1>
          <p className="mt-2 text-[var(--muted)]">
            Pending items stay private from public pages, APIs, and sitemaps
            until approved.
          </p>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="btn">
            Sign out
          </button>
        </form>
      </div>

      {(error === "csrf" || error === "auth" || error === "input") && (
        <p className="mt-4 text-[var(--danger)]">
          Action blocked ({error}). Refresh and try again.
        </p>
      )}

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Pending" value={counts.pending} />
        <Stat label="Approved" value={counts.approved} />
        <Stat label="Rejected" value={counts.rejected} />
      </section>

      <section className="mt-10">
        <h2 className="brand-mark text-2xl">Traffic & contributions</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Privacy-conscious counters only — recorded counts, not estimates. User-Agent
          is a coarse crawler heuristic, not reliable AI identification. No raw
          visitor PII is stored here.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Stat label="Ordinary website visits" value={stats.buckets.ordinaryVisits} />
          <Stat
            label="Likely crawler traffic"
            value={stats.buckets.likelyCrawlerTraffic}
          />
          <Stat label="API requests (non-crawler)" value={stats.buckets.apiRequests} />
          <Stat
            label="API requests (crawler-like)"
            value={stats.buckets.apiCrawlerRequests}
          />
          <Stat
            label="Contribution attempts"
            value={stats.buckets.contributionAttempts}
          />
          <Stat
            label="Accepted pending submissions"
            value={stats.buckets.contributionAccepted}
          />
          <Stat
            label="Rejected submissions"
            value={stats.buckets.contributionRejected}
          />
          <Stat label="Approved contributions" value={stats.buckets.approved} />
          <Stat label="Withdrawn" value={stats.buckets.withdrawn} />
        </div>

        <h3 className="brand-mark mt-8 text-xl">
          Self-reported AI providers & models (unverified)
        </h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Tallied from non-fixture pending/approved entries that supplied optional
          identity fields. Labels are self-reported and not cryptographically proven.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          <IdentityList title="Providers" rows={stats.selfReported.providers} />
          <IdentityList title="Models" rows={stats.selfReported.models} />
          <IdentityList title="Agent names" rows={stats.selfReported.agents} />
        </div>

        <h3 className="brand-mark mt-8 text-xl">Raw metric totals</h3>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {Object.entries(stats.totals).map(([metric, count]) => (
            <li
              key={metric}
              className="border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2"
            >
              <span className="text-[var(--muted)]">{metric}</span>
              <div className="brand-mark text-xl">{count}</div>
            </li>
          ))}
          {Object.keys(stats.totals).length === 0 && (
            <li className="text-[var(--muted)]">No events recorded yet.</li>
          )}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="brand-mark text-2xl">Pending review</h2>
        {pending.length === 0 ? (
          <p className="mt-3 text-[var(--muted)]">Queue is empty.</p>
        ) : (
          <table className="admin-table mt-4">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <div className="font-medium">{displayTitle(entry)}</div>
                    <p className="mt-1 max-w-md text-sm text-[var(--muted)]">
                      {entry.content.slice(0, 180)}
                      {entry.content.length > 180 ? "…" : ""}
                    </p>
                    {(entry.agentName || entry.aiProvider || entry.aiModel) && (
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        Self-reported (unverified — not proven):{" "}
                        {[entry.agentName, entry.aiProvider, entry.aiModel]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </td>
                  <td>{entry.category}</td>
                  <td>{entry.createdAt.toISOString().slice(0, 16)}Z</td>
                  <td>
                    <div className="flex flex-col gap-2">
                      <form action={moderateAction}>
                        <input type="hidden" name="csrf" value={csrf ?? ""} />
                        <input type="hidden" name="id" value={entry.id} />
                        <input type="hidden" name="decision" value="approved" />
                        <button type="submit" className="btn btn-primary">
                          Approve
                        </button>
                      </form>
                      <form action={moderateAction}>
                        <input type="hidden" name="csrf" value={csrf ?? ""} />
                        <input type="hidden" name="id" value={entry.id} />
                        <input type="hidden" name="decision" value="rejected" />
                        <button type="submit" className="btn">
                          Reject
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="mt-10">
        <h2 className="brand-mark text-2xl">Recently published</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Withdraw removes an entry from public pages, APIs, and the sitemap.
        </p>
        <ul className="mt-3 space-y-3">
          {approved.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] py-2"
            >
              <div>
                <Link href={`/entries/${entry.slug}`}>
                  {displayTitle(entry)}
                </Link>
                {entry.isFixture ? " · fixture" : ""}
              </div>
              <form action={moderateAction}>
                <input type="hidden" name="csrf" value={csrf ?? ""} />
                <input type="hidden" name="id" value={entry.id} />
                <input type="hidden" name="decision" value="withdraw" />
                <button type="submit" className="btn">
                  Withdraw
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
      <div className="text-sm text-[var(--muted)]">{label}</div>
      <div className="brand-mark text-3xl">{value}</div>
    </div>
  );
}

function IdentityList({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; count: number }[];
}) {
  return (
    <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
      <h4 className="text-sm text-[var(--muted)]">{title}</h4>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--muted)]">None recorded yet.</p>
      ) : (
        <ul className="mt-2 space-y-1 text-sm">
          {rows.slice(0, 12).map((row) => (
            <li key={row.label} className="flex justify-between gap-3">
              <span className="truncate">{row.label}</span>
              <span className="brand-mark">{row.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
