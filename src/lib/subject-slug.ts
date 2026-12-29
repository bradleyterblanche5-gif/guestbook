/** Safe public subject path segment — lowercase kebab, no arbitrary paths. */
const SUBJECT_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeSubjectTag(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export function isSafeSubjectSlug(slug: string): boolean {
  return slug.length >= 1 && slug.length <= 40 && SUBJECT_RE.test(slug);
}

export function subjectPath(tag: string): string {
  const slug = normalizeSubjectTag(tag);
  return `/subjects/${encodeURIComponent(slug)}`;
}
