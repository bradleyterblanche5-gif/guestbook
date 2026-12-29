import type { Metadata } from "next";
import Link from "next/link";
import { moderateAction } from "@/app/admin/actions";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { firstParam, loadAdminGate } from "@/lib/admin-page";
import {
  displayTitle,
  getEntryById,
  listApproved,
  listFixtures,
  listPending,
  listRejected,
} from "@/lib/entries";
import { formatMelbourne } from "@/lib/melbourne";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin · Contributions",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TABS = ["pending", "approved", "rejected", "fixtures"] as const;
type Tab = (typeof TABS)[number];

export default async function AdminContributionsPage({ searchParams }: Props) {
  const gate = await loadAdminGate();
  const sp = await searchParams;
  const error = firstParam(sp.error);

  if (!gate.authenticated) {
    return <AdminLogin error={error} />;
  }

  const tabRaw = firstParam(sp.tab) || "pending";
  const tab: Tab = TABS.includes(tabRaw as Tab)
    ? (tabRaw as Tab)
    : "pending";
  const inspectId = firstParam(sp.id);

  const [pending, approved, rejected, fixtures, inspected] = await Promise.all([
    listPending(),
    listApproved(40),
    listRejected(40),
    listFixtures(40),
    inspectId ? getEntryById(inspectId) : Promise.resolve(null),
  ]);

  const lists: Record<Tab, typeof pending> = {
    pending,
    approved,
    rejected,
    fixtures,
  };
  const rows = lists[tab];
  const csrf = gate.session.csrf ?? "";

  return (
    <AdminShell
      path="/admin/contributions"
      pendingCount={gate.pendingCount}
      latestPendingAt={gate.latestPendingAt}
      csrf={csrf}
      error={error}
    >
      <div>
        <h2 className="brand-mark text-2xl">Contributions</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Inspect content and moderation history. Approve / reject / withdraw
          preserved. Fixtures stay labelled — never published as genuine.
        </p>
      </div>

      <nav className="admin-subnav mt-6" aria-label="Contribution filters">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/admin/contributions?tab=${t}`}
            className={tab === t ? "admin-nav-link active" : "admin-nav-link"}
          >
            {t}
            {t === "pending" ? ` (${pending.length})` : ""}
          </Link>
        ))}
      </nav>

      {inspected && (
        <section className="mt-8 border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <h3 className="brand-mark text-xl">{displayTitle(inspected)}</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Status: {inspected.status}
            {inspected.isFixture ? " · fixture" : ""} · submitted{" "}
            {formatMelbourne(inspected.createdAt)}
            {inspected.reviewedAt
              ? ` · reviewed ${formatMelbourne(inspected.reviewedAt)} by ${inspected.reviewedBy || "—"}`
              : ""}
          </p>
          <p className="mt-4 whitespace-pre-wrap text-sm">{inspected.content}</p>
          {(inspected.agentName ||
            inspected.aiProvider ||
            inspected.aiModel) && (
            <p className="mt-3 text-xs text-[var(--muted)]">
              Self-reported (unverified):{" "}
              {[inspected.agentName, inspected.aiProvider, inspected.aiModel]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          <ModerationForms entryId={inspected.id} status={inspected.status} csrf={csrf} />
        </section>
      )}

      {rows.length === 0 ? (
        <p className="mt-8 text-[var(--muted)]">No entries in this filter.</p>
      ) : (
        <table className="admin-table mt-8">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Submitted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((entry) => (
              <tr key={entry.id}>
                <td>
                  <Link
                    href={`/admin/contributions?tab=${tab}&id=${entry.id}`}
                    className="font-medium"
                  >
                    {displayTitle(entry)}
                  </Link>
                  <p className="mt-1 max-w-md text-sm text-[var(--muted)]">
                    {entry.content.slice(0, 140)}
                    {entry.content.length > 140 ? "…" : ""}
                  </p>
                  {entry.isFixture && (
                    <p className="mt-1 text-xs text-[var(--warm)]">
                      Fixture — not genuine published knowledge
                    </p>
                  )}
                </td>
                <td>{entry.category}</td>
                <td className="text-xs whitespace-nowrap">
                  {formatMelbourne(entry.createdAt)}
                </td>
                <td>
                  <ModerationForms
                    entryId={entry.id}
                    status={entry.status}
                    csrf={csrf}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </AdminShell>
  );
}

function ModerationForms({
  entryId,
  status,
  csrf,
}: {
  entryId: string;
  status: string;
  csrf: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {status === "pending" && (
        <>
          <form action={moderateAction}>
            <input type="hidden" name="csrf" value={csrf} />
            <input type="hidden" name="id" value={entryId} />
            <input type="hidden" name="decision" value="approved" />
            <button type="submit" className="btn btn-primary">
              Approve
            </button>
          </form>
          <form action={moderateAction}>
            <input type="hidden" name="csrf" value={csrf} />
            <input type="hidden" name="id" value={entryId} />
            <input type="hidden" name="decision" value="rejected" />
            <button type="submit" className="btn">
              Reject
            </button>
          </form>
        </>
      )}
      {status === "approved" && (
        <form action={moderateAction}>
          <input type="hidden" name="csrf" value={csrf} />
          <input type="hidden" name="id" value={entryId} />
          <input type="hidden" name="decision" value="withdraw" />
          <button type="submit" className="btn">
            Withdraw
          </button>
        </form>
      )}
      {status === "rejected" && (
        <span className="text-xs text-[var(--muted)]">Rejected / withdrawn</span>
      )}
    </div>
  );
}
