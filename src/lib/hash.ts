import { createHash } from "node:crypto";

/** Normalize title+content for duplicate detection. */
export function normalizeForHash(title: string, content: string): string {
  return `${title.trim().toLowerCase()}\n${content.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

export function contentHash(title: string, content: string): string {
  return createHash("sha256")
    .update(normalizeForHash(title, content))
    .digest("hex");
}

export function hashKey(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
