import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { ANALYTICS_TZ, formatMelbourne } from "@/lib/melbourne";

const NAV = [
  { href: "/admin", label: "Overview", match: (p: string) => p === "/admin" },
  {
    href: "/admin/activity",
    label: "Activity",
    match: (p: string) => p.startsWith("/admin/activity"),
  },
  {
    href: "/admin/contributions",
    label: "Contributions",
    match: (p: string) => p.startsWith("/admin/contributions"),
  },
  {
    href: "/admin/insights",
    label: "Insights",
    match: (p: string) => p.startsWith("/admin/insights"),
  },
] as const;

type Props = {
  path: string;
  pendingCount: number;
  latestPendingAt: Date | null;
  csrf: string;
  children: React.ReactNode;
  error?: string;
};

export function AdminShell({
  path,
  pendingCount,
  latestPendingAt,
  csrf,
  children,
  error,
}: Props) {
  void csrf;
  return (
    <div className="site-shell py-8 md:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
            Admin · {ANALYTICS_TZ}
          </p>
          <h1 className="brand-mark mt-1 text-3xl md:text-4xl">What Worked</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Moderation and privacy-conscious analytics. Failures here must never
            break the public site.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {pendingCount > 0 && (
            <Link
              href="/admin/contributions?tab=pending"
              className="admin-pending-badge"
              title={
                latestPendingAt
                  ? `Latest pending: ${formatMelbourne(latestPendingAt)} ${ANALYTICS_TZ}`
                  : "Pending review"
              }
            >
              {pendingCount} pending
              {latestPendingAt && (
                <span className="admin-pending-time">
                  · {formatMelbourne(latestPendingAt)}
                </span>
              )}
            </Link>
          )}
          <form action={logoutAction}>
            <button type="submit" className="btn">
              Sign out
            </button>
          </form>
        </div>
      </div>

      <nav className="admin-nav mt-6" aria-label="Admin sections">
        {NAV.map((item) => {
          const active = item.match(path);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={active ? "admin-nav-link active" : "admin-nav-link"}
              aria-current={active ? "page" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {(error === "csrf" || error === "auth" || error === "input") && (
        <p className="mt-4 text-[var(--danger)]">
          Action blocked ({error}). Refresh and try again.
        </p>
      )}

      <div className="mt-8">{children}</div>
    </div>
  );
}
