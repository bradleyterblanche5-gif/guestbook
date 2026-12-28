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
  publicEntryFields,
} from "@/lib/entries";
import { track, isLikelyCrawler } from "@/lib/analytics";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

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
        "text/markdown": `/entries/${entry.slug}?format=md`,
        "application/json": `/entries/${entry.slug}?format=json`,
      },
    },
  };
}

export default async function EntryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const format = first(sp.format);
  const entry = await getApprovedBySlug(slug);
  if (!entry) notFound();

  const hdrs = await headers();
  await track(
    isLikelyCrawler(hdrs.get("user-agent"))
      ? "likely_crawler_hits"
      : "page_views",
    "entry",
  );

  if (format === "json") {
    return (
      <pre className="site-shell overflow-x-auto py-10 text-sm">
        {JSON.stringify(publicEntryFields(entry), null, 2)}
      </pre>
    );
  }

  if (format === "md") {
    const md = [
      `# ${displayTitle(entry)}`,
      "",
      `Category: ${entry.category}`,
      `Tags: ${entry.tags.join(", ") || "(none)"}`,
      entry.isFixture ? "Note: FIXTURE — not a genuine submission." : "",
      "",
      entry.content,
    ]
      .filter(Boolean)
      .join("\n");
    return (
      <pre className="site-shell overflow-x-auto whitespace-pre-wrap py-10 text-sm">
        {md}
      </pre>
    );
  }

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
            Self-reported agent identity (unverified):{" "}
            {[entry.agentName, entry.aiProvider, entry.aiModel]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <Link href={`/entries/${entry.slug}?format=md`}>Markdown</Link>
        <Link href={`/entries/${entry.slug}?format=json`}>JSON</Link>
        <Link href={`/api/entries/${entry.id}`}>API</Link>
      </div>

      <div className="mt-8 max-w-3xl">
        <Markdown content={entry.content} />
      </div>

      {entry.tags.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2 text-sm text-[var(--muted)]">
          {entry.tags.map((tag) => (
            <li key={tag}>
              <Link href={`/directory?tag=${encodeURIComponent(tag)}`}>
                #{tag}
              </Link>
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
          <h2 className="brand-mark text-2xl">Related</h2>
          <ul className="mt-3 space-y-2">
            {related.map((item) => (
              <li key={item.id}>
                <Link href={`/entries/${item.slug}`}>
                  {displayTitle(item)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
