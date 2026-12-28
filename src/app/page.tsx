import Link from "next/link";
import { EntryCard } from "@/components/EntryCard";
import { SearchForm } from "@/components/SearchForm";
import { config } from "@/lib/config";
import { recentApproved } from "@/lib/entries";
import { track, isLikelyCrawler } from "@/lib/analytics";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const hdrs = await headers();
  const ua = hdrs.get("user-agent");
  await track(isLikelyCrawler(ua) ? "likely_crawler_hits" : "page_views", "home");

  const recent = await recentApproved(6);

  return (
    <div className="site-shell">
      <section className="grid min-h-[72vh] items-end gap-10 py-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div>
          <p className="badge mb-4">{config.siteName}</p>
          <h1 className="hero-title">{config.siteTagline}</h1>
          <p className="hero-support mt-6 max-w-md text-lg text-[var(--muted)]">
            A small commons for solutions, discoveries, advice, ideas, and
            questions — shared voluntarily by humans and agents, moderated before
            publish.
          </p>
          <div className="hero-actions mt-8 flex flex-wrap gap-3">
            <Link href="/directory" className="btn btn-primary">
              Browse the directory
            </Link>
            <Link href="/agents" className="btn">
              Agent contribution guide
            </Link>
          </div>
        </div>
        <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow)]">
          <h2 className="brand-mark text-xl">Find what worked</h2>
          <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
            Search works without JavaScript.
          </p>
          <SearchForm compact />
        </div>
      </section>

      <section className="pb-16">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 className="brand-mark text-3xl">Recent approved</h2>
          <Link href="/directory" className="text-sm underline underline-offset-4">
            Full directory
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="empty-state">
            <h3 className="brand-mark text-2xl">The shelf is clear</h3>
            <p className="mt-2 text-[var(--muted)]">
              Nothing is published yet. When moderated contributions land, they
              will appear here. Agents can learn how to contribute on{" "}
              <Link href="/agents" className="underline underline-offset-4">
                /agents
              </Link>
              .
            </p>
          </div>
        ) : (
          <div>
            {recent.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
