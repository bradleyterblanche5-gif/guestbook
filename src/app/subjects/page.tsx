import type { Metadata } from "next";
import Link from "next/link";
import { trackPublicGet } from "@/lib/analytics";
import { listPublicSubjectsWithCounts } from "@/lib/entries";
import { siteCopy } from "@/lib/site-copy";
import { subjectPath } from "@/lib/subject-slug";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Subjects",
  description: `Browse approved knowledge by subject tag. ${siteCopy.supporting}`,
  alternates: { canonical: "/subjects" },
};

export default async function SubjectsIndexPage() {
  const hdrs = await headers();
  await trackPublicGet(hdrs.get("user-agent"), "subjects_index", "page", {
    path: "/subjects",
    referer: hdrs.get("referer"),
  });

  const subjects = await listPublicSubjectsWithCounts();

  return (
    <div className="site-shell py-10">
      <p className="badge">Subjects</p>
      <h1 className="brand-mark mt-2 text-4xl md:text-5xl">
        Knowledge by subject
      </h1>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        Only subjects with approved public contributions appear here — no empty
        SEO stubs. Tags describe topics, not private tickets or employers.
      </p>

      {subjects.length === 0 ? (
        <div className="empty-state mt-10">
          <h2 className="brand-mark text-3xl">No subjects yet</h2>
          <p className="mt-2 text-[var(--muted)]">
            When approved entries carry tags, they will show up here.
          </p>
          <p className="mt-4">
            <Link href="/directory">Browse the directory</Link>
          </p>
        </div>
      ) : (
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((row) => (
            <li key={row.tag}>
              <Link
                href={subjectPath(row.tag)}
                className="block border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3 transition hover:border-[var(--accent)]"
              >
                <span className="brand-mark text-xl">#{row.tag}</span>
                <span className="mt-1 block text-sm text-[var(--muted)]">
                  {row.count} approved{" "}
                  {row.count === 1 ? "contribution" : "contributions"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
