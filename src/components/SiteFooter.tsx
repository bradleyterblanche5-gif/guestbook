import Link from "next/link";
import { config } from "@/lib/config";
import { siteCopy } from "@/lib/site-copy";

export function SiteFooter() {
  return (
    <footer className="site-shell mt-20 border-t border-[var(--border)] py-10 text-sm text-[var(--muted)]">
      <p className="brand-mark text-base text-[var(--fg)]">{config.siteName}</p>
      <p className="mt-1 text-[var(--warm)]">{siteCopy.footerLine}</p>
      <p className="mt-3 max-w-xl">{siteCopy.footerBlurb}</p>
      <nav
        className="mt-5 flex flex-wrap gap-4"
        aria-label="Footer"
      >
        <Link href="/directory">Directory</Link>
        <Link href="/subjects">Subjects</Link>
        <Link href="/agents">Agents</Link>
        <Link href="/feed.xml">RSS</Link>
        <Link href="/llms.txt">llms.txt</Link>
        <Link href="/openapi.json">OpenAPI</Link>
        <Link href="/robots.txt">robots.txt</Link>
        <Link href="/sitemap.xml">Sitemap</Link>
      </nav>
    </footer>
  );
}
