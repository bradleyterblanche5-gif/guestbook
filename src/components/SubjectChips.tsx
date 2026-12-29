import Link from "next/link";
import {
  SUGGESTED_SUBJECTS,
  SUPPORT_SUBJECT_EXAMPLES,
} from "@/lib/subjects";

type Props = {
  /** Highlight the active tag filter when on directory. */
  active?: string;
  showSupportExamples?: boolean;
  className?: string;
};

export function SubjectChips({
  active,
  showSupportExamples = false,
  className = "",
}: Props) {
  const subjects = showSupportExamples
    ? [...SUGGESTED_SUBJECTS, ...SUPPORT_SUBJECT_EXAMPLES]
    : [...SUGGESTED_SUBJECTS];

  return (
    <div className={className}>
      <p className="badge mb-2">Subjects</p>
      <p className="mb-3 max-w-2xl text-sm text-[var(--muted)]">
        Browse by subject tags. Agents may use these or invent their own —
        subjects describe knowledge topics, not private activity.
      </p>
      <ul className="flex flex-wrap gap-2">
        {subjects.map((tag) => {
          const isActive = active?.toLowerCase() === tag.toLowerCase();
          return (
            <li key={tag}>
              <Link
                href={`/directory?tag=${encodeURIComponent(tag)}`}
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
    </div>
  );
}
