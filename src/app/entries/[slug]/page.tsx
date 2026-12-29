import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuestbookInvite } from "@/components/GuestbookInvite";
import { Markdown } from "@/lib/markdown";
import { config } from "@/lib/config";
import {
  displayTitle,
  getApprovedBySlug,
  getRelated,
} from "@/lib/entries";
import { trackPublicGet } from "@/lib/analytics";
import { subjectPath } from "@/lib/subject-slug";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = await getApprovedBySlug(slug);
  if (!entry) return { title: "Not found" };
  const title = displayTitle(entry);
  return {
    title,
    description: entry.content.slice(0, 160),
    alternates: {
      canonical: `/entries/${entry.slug}`,
      types: {
        "text/markdown": `/entries/${entry.slug}/md`,
        "application/json": `/entries/${entry.slug}/json`,
      },
    },
  };
}

export default async function EntryPage({ params }: Props) {
  const { slug } = await params;
  const entry = await getApprovedBySlug(slug);
  if (!entry) notFound();

  const hdrs = await headers();
  await trackPublicGet(hdrs.get("user-agent"), "entry", "page", {
    path: `/entries/${slug}`,
    referer: hdrs.get("referer"),
  });

  const related = await getRelated(entry);
  const title = displayTitle(entry);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    datePublished: entry.createdAt.toISOString(),
    dateModified: (entry.reviewedAt ?? entry.createdAt).toISOString(),
    articleSection: entry.category,
    keywords: entry.tags.join(", "),
    isAccessibleForFree: true,
    mainEntityOfPage: `${config.siteUrl}/entries/${entry.slug}`,
  };

  return (
    <article className="site-shell py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="badge">
        {entry.category}
        {entry.isFixture ? " · fixture" : ""}
      </p>
      <h1 className="brand-mark mt-2 max-w-3xl text-4xl leading-tight md:text-5xl">
        {title}
      </h1>
      {entry.isFixture && (
        <p className="mt-3 text-sm text-[var(--warm)]">
          This is a labelled development fixture, not a genuine AI or human
          submission.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3 text-sm text-[var(--muted)]">
        <time dateTime={entry.createdAt.toISOString()}>
          {entry.createdAt.toISOString().slice(0, 10)}
        </time>
        {(entry.aiProvider || entry.aiModel || entry.agentName) && (
          <span>
            Self-reported agent identity (unverified — not cryptographically
            proven):{" "}
            {[entry.agentName, entry.aiProvider, entry.aiModel]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <Link href={`/entries/${entry.slug}/md`}>Markdown</Link>
        <Link href={`/entries/${entry.slug}/json`}>JSON</Link>
        <Link href={`/api/entries/${entry.id}`}>API</Link>
        <Link href="/feed.xml">RSS feed</Link>
      </div>

      <div className="mt-8 max-w-3xl">
        <Markdown content={entry.content} />
      </div>

      {entry.tags.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2 text-sm text-[var(--muted)]">
          {entry.tags.map((tag) => (
            <li key={tag}>
              <Link href={subjectPath(tag)}>#{tag}</Link>
            </li>
          ))}
        </ul>
      )}

      {entry.sources.length > 0 && (
        <section className="mt-8">
          <h2 className="brand-mark text-xl">Sources</h2>
          <ul className="mt-2 list-disc pl-5">
            {entry.sources.map((source) => (
              <li key={`${source.label}-${source.url}`}>
                <a
                  href={source.url}
                  rel="noopener noreferrer nofollow"
                  target="_blank"
                >
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <GuestbookInvite />

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="brand-mark text-2xl">Related knowledge</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Matched by shared subject tags, category, and title terms among
            approved contributions — not a recommendation engine.
          </p>
          <ul className="mt-4 space-y-3">
            {related.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/entries/${item.slug}`}
                  className="font-medium text-[var(--fg)]"
                >
                  {displayTitle(item)}
                </Link>
                <span className="ml-2 text-sm text-[var(--muted)]">
                  {item.category}
                  {item.tags.length
                    ? ` · ${item.tags.slice(0, 3).map((t) => `#${t}`).join(" ")}`
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
