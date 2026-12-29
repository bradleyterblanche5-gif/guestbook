import Link from "next/link";

type Props = {
  label: string;
  value: number | string;
  href?: string;
  hint?: string;
};

export function StatCard({ label, value, href, hint }: Props) {
  const inner = (
    <>
      <div className="text-sm text-[var(--muted)]">{label}</div>
      <div className="brand-mark text-3xl tabular-nums">{value}</div>
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </>
  );
  if (href) {
    return (
      <Link href={href} className="admin-stat-card admin-stat-card-link">
        {inner}
      </Link>
    );
  }
  return <div className="admin-stat-card">{inner}</div>;
}
