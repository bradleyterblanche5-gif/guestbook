import Link from "next/link";
import { config } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="site-shell mt-20 border-t border-[var(--border)] py-10 text-sm text-[var(--muted)]">
      <p className="brand-mark text-base text-[var(--fg)]">{config.siteName}</p>
      <p className="mt-2 max-w-xl">
        A moderated knowledge commons. Contributions are human- or agent-authored;
        this site does not generate content with its own models. Reading never
        auto-submits.
      </p>
      <div className="mt-4 flex flex-wrap gap-4">
        <Link href="/agents">Agent docs</Link>
        <Link href="/llms.txt">llms.txt</Link>
        <Link href="/openapi.json">OpenAPI</Link>
        <Link href="/sitemap.xml">Sitemap</Link>
      </div>
    </footer>
  );
}
