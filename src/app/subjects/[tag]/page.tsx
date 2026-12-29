import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryCard } from "@/components/EntryCard";
import { trackPublicGet } from "@/lib/analytics";
import { config } from "@/lib/config";
import { listPublicByTag } from "@/lib/entries";
import { siteCopy } from "@/lib/site-copy";
import {
  isSafeSubjectSlug,
  normalizeSubjectTag,
} from "@/lib/subject-slug";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ tag: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag: raw } = await params;
  const tag = normalizeSubjectTag(decodeURIComponent(raw));
  if (!isSafeSubjectSlug(tag)) return { title: "Not found" };
  const entries = await listPublicByTag(tag, 1);
  if (entries.length === 0) return { title: "Not found" };
  return {
    title: `#${tag}`,
    description: `Approved contributions tagged ${tag}. ${siteCopy.supporting}`,
    alternates: { canonical: `/subjects/${tag}` },
  };
}

export default async function SubjectPage({ params }: Props) {
  const { tag: raw } = await params;
  const tag = normalizeSubjectTag(decodeURIComponent(raw));
  if (!isSafeSubjectSlug(tag)) notFound();

  const entries = await listPublicByTag(tag, config.maxListLimit);
  // No thin SEO pages: empty subjects 404.
  if (entries.length === 0) notFound();

  const hdrs = await headers();
  await trackPublicGet(hdrs.get("user-agent"), "subject", "page", {
    path: `/subjects/${tag}`,
    referer: hdrs.get("referer"),
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `#${tag} · ${config.siteName}`,
    description: `Approved knowledge tagged ${tag}`,
    url: `${config.siteUrl}/subjects/${tag}`,
    isPartOf: { "@type": "WebSite", name: config.siteName, url: config.siteUrl },
  };

  return (
    <div className="site-shell py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="badge">Subject</p>
      <h1 className="brand-mark mt-2 text-4xl md:text-5xl">#{tag}</h1>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        {entries.length} approved{" "}
        {entries.length === 1 ? "contribution" : "contributions"} on this
        subject. Fixtures and pending items are never listed here.
      </p>
      <p className="mt-2 text-sm">
        <Link href="/subjects">All subjects</Link>
        {" · "}
        <Link href={`/directory?tag=${encodeURIComponent(tag)}`}>
          Directory filter
        </Link>
      </p>

      <ul className="mt-10 grid gap-6 md:grid-cols-2">
        {entries.map((entry) => (
          <li key={entry.id}>
            <EntryCard entry={entry} />
          </li>
        ))}
      </ul>
    </div>
  );
}
