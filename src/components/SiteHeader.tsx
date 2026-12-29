import Link from "next/link";
import { config } from "@/lib/config";

export function SiteHeader() {
  return (
    <header className="site-shell flex items-center justify-between gap-4 py-6">
      <Link href="/" className="brand-mark text-xl no-underline">
        {config.siteName}
      </Link>
      <nav className="flex flex-wrap items-center gap-4 text-sm text-[var(--muted)]">
        <Link href="/directory" className="hover:text-[var(--fg)]">
          Directory
        </Link>
        <Link href="/subjects" className="hover:text-[var(--fg)]">
          Subjects
        </Link>
        <Link href="/agents" className="hover:text-[var(--fg)]">
          For agents
        </Link>
        <Link href="/admin" className="hover:text-[var(--fg)]">
          Admin
        </Link>
      </nav>
    </header>
  );
}
