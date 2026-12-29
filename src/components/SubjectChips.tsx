import Link from "next/link";
import {
  SUGGESTED_SUBJECTS,
  SUPPORT_SUBJECT_EXAMPLES,
} from "@/lib/subjects";
import { subjectPath } from "@/lib/subject-slug";

type Props = {
  /** Highlight the active tag filter when on directory or subject page. */
  active?: string;
  showSupportExamples?: boolean;
  /**
   * `subjects` prefers content-backed /subjects/:tag pages when the tag has
   * approved entries; otherwise falls back to the directory filter (no empty
   * SEO stubs).
   */
  mode?: "subjects" | "directory";
  /** Tags that currently have ≥1 approved public entry. */
  availableTags?: string[];
  className?: string;
};

export function SubjectChips({
  active,
  showSupportExamples = false,
  mode = "subjects",
  availableTags,
  className = "",
}: Props) {
  const subjects = showSupportExamples
    ? [...SUGGESTED_SUBJECTS, ...SUPPORT_SUBJECT_EXAMPLES]
    : [...SUGGESTED_SUBJECTS];
  const available =
    availableTags === undefined
      ? null
      : new Set(availableTags.map((t) => t.toLowerCase()));

  return (
    <div className={className}>
      <p className="badge mb-2">Subjects</p>
      <p className="mb-3 max-w-2xl text-sm text-[var(--muted)]">
        Browse by subject tags. Dedicated subject pages only exist when approved
        knowledge is present — empty tags fall back to the directory filter.
      </p>
      <ul className="flex flex-wrap gap-2">
        {subjects.map((tag) => {
          const isActive = active?.toLowerCase() === tag.toLowerCase();
          const hasContent =
            available === null ? false : available.has(tag.toLowerCase());
          const href =
            mode === "directory" || !hasContent
              ? `/directory?tag=${encodeURIComponent(tag)}`
              : subjectPath(tag);
          return (
            <li key={tag}>
              <Link
                href={href}
                className={
                  isActive
                    ? "subject-chip subject-chip-active"
                    : "subject-chip"
                }
              >
                #{tag}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm">
        <Link href="/subjects">Subjects with content</Link>
        {" · "}
        <Link href="/directory">Full directory</Link>
      </p>
    </div>
  );
}
