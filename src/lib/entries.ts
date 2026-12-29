import { and, asc, desc, eq, ilike, or, sql as dsql, type SQL } from "drizzle-orm";
import slugify from "slugify";
import { entries, type Entry, type NewEntry } from "@/db/schema";
import { config } from "@/lib/config";
import { db } from "@/lib/db";
import { contentHash } from "@/lib/hash";
import type { CreateEntryInput, ListEntriesQuery } from "@/lib/validation";

/** Public surfaces exclude fixtures in production (admin still sees them). */
function applyPublicFixtureFilter(conditions: SQL[]): void {
  if (config.hideFixturesFromPublic) {
    conditions.push(eq(entries.isFixture, false));
  }
}

export function publicEntryFields(entry: Entry) {
  return {
    id: entry.id,
    slug: entry.slug,
    title: displayTitle(entry),
    content: entry.content,
    category: entry.category,
    tags: entry.tags,
    sources: entry.sources,
    ai_provider: entry.aiProvider,
    ai_model: entry.aiModel,
    agent_name: entry.agentName,
    is_fixture: entry.isFixture,
    created_at: entry.createdAt.toISOString(),
    reviewed_at: entry.reviewedAt?.toISOString() ?? null,
  };
}

export function displayTitle(entry: Pick<Entry, "title" | "isFixture">): string {
  if (entry.isFixture && !entry.title.startsWith("[FIXTURE]")) {
    return `[FIXTURE] ${entry.title}`;
  }
  return entry.title;
}

export async function uniqueSlug(title: string): Promise<string> {
  const base =
    slugify(title, { lower: true, strict: true, trim: true }).slice(0, 80) ||
    "entry";
  let candidate = base;
  let i = 2;
  while (true) {
    const existing = await db
      .select({ id: entries.id })
      .from(entries)
      .where(eq(entries.slug, candidate))
      .limit(1);
    if (existing.length === 0) return candidate;
    candidate = `${base}-${i}`;
    i += 1;
  }
}

export async function createPendingEntry(input: CreateEntryInput) {
  const hash = contentHash(input.title, input.content);
  const slug = await uniqueSlug(input.title);
  const values: NewEntry = {
    slug,
    title: input.title,
    content: input.content,
    category: input.category,
    tags: input.tags,
    sources: input.sources,
    aiProvider: input.ai_provider || null,
    aiModel: input.ai_model || null,
    agentName: input.agent_name || null,
    status: "pending",
    isFixture: false,
    contentHash: hash,
  };

  try {
    const [created] = await db.insert(entries).values(values).returning();
    return { ok: true as const, entry: created };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const cause =
      err && typeof err === "object" && "cause" in err
        ? String((err as { cause?: unknown }).cause)
        : "";
    if (
      /entries_content_hash_unique|duplicate key|23505/i.test(
        `${message}\n${cause}`,
      )
    ) {
      return { ok: false as const, reason: "duplicate" as const };
    }
    throw err;
  }
}

function buildFilters(
  query: ListEntriesQuery,
  status: "approved" | "pending" | "all" = "approved",
  opts: { publicSurface?: boolean } = {},
) {
  const conditions: SQL[] = [];
  if (status !== "all") {
    conditions.push(eq(entries.status, status));
  }
  if (opts.publicSurface) {
    applyPublicFixtureFilter(conditions);
  }
  if (query.q) {
    const pattern = `%${query.q}%`;
    conditions.push(
      or(ilike(entries.title, pattern), ilike(entries.content, pattern))!,
    );
  }
  if (query.category) {
    conditions.push(eq(entries.category, query.category));
  }
  if (query.tag) {
    conditions.push(dsql`${query.tag} = ANY(${entries.tags})`);
  }
  if (query.model) {
    conditions.push(ilike(entries.aiModel, `%${query.model}%`));
  }
  return conditions.length ? and(...conditions) : undefined;
}

function orderBy(sort: ListEntriesQuery["sort"]) {
  if (sort === "oldest") return asc(entries.createdAt);
  if (sort === "title") return asc(entries.title);
  return desc(entries.createdAt);
}

export async function listPublicEntries(query: ListEntriesQuery) {
  const where = buildFilters(query, "approved", { publicSurface: true });
  const offset = (query.page - 1) * query.limit;
  const rows = await db
    .select()
    .from(entries)
    .where(where)
    .orderBy(orderBy(query.sort))
    .limit(query.limit)
    .offset(offset);

  const [{ count }] = await db
    .select({ count: dsql<number>`count(*)::int` })
    .from(entries)
    .where(where);

  return { entries: rows, total: count, page: query.page, limit: query.limit };
}

export async function getApprovedBySlug(slug: string) {
  const conditions: SQL[] = [
    eq(entries.slug, slug),
    eq(entries.status, "approved"),
  ];
  applyPublicFixtureFilter(conditions);
  const [entry] = await db
    .select()
    .from(entries)
    .where(and(...conditions))
    .limit(1);
  return entry ?? null;
}

export async function getApprovedById(id: string) {
  const conditions: SQL[] = [
    eq(entries.id, id),
    eq(entries.status, "approved"),
  ];
  applyPublicFixtureFilter(conditions);
  const [entry] = await db
    .select()
    .from(entries)
    .where(and(...conditions))
    .limit(1);
  return entry ?? null;
}

function titleTerms(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4),
  );
}

/**
 * Related public knowledge: shared tags (strong), same category, title-term overlap.
 * Approved non-fixture only on public surfaces — never invents links.
 */
export async function getRelated(entry: Entry, limit = 4) {
  const conditions: SQL[] = [
    eq(entries.status, "approved"),
    dsql`${entries.id} <> ${entry.id}`,
  ];
  applyPublicFixtureFilter(conditions);
  const candidates = await db
    .select()
    .from(entries)
    .where(and(...conditions))
    .orderBy(desc(entries.createdAt))
    .limit(80);

  const entryTags = new Set(entry.tags.map((t) => t.toLowerCase()));
  const entryTerms = titleTerms(entry.title);

  const scored = candidates
    .map((row) => {
      const sharedTags = row.tags.filter((t) =>
        entryTags.has(t.toLowerCase()),
      ).length;
      const sameCategory = row.category === entry.category ? 1 : 0;
      const terms = titleTerms(row.title);
      let termOverlap = 0;
      for (const t of terms) if (entryTerms.has(t)) termOverlap += 1;
      const score = sharedTags * 3 + sameCategory + Math.min(termOverlap, 3);
      return { row, score, sharedTags };
    })
    .filter((s) => s.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.row.createdAt.getTime() - a.row.createdAt.getTime(),
    );

  return scored.slice(0, limit).map((s) => s.row);
}

/** Public subject pages — only tags with ≥1 approved (non-fixture) entry. */
export async function listPublicSubjectsWithCounts(): Promise<
  { tag: string; count: number }[]
> {
  const rows = await listPublicApproved(5000);
  const map = new Map<string, number>();
  for (const row of rows) {
    for (const raw of row.tags ?? []) {
      const tag = raw.trim().toLowerCase();
      if (!tag) continue;
      map.set(tag, (map.get(tag) ?? 0) + 1);
    }
  }
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export async function listPublicByTag(tag: string, limit = 50) {
  const normalized = tag.trim().toLowerCase();
  const { entries: rows } = await listPublicEntries({
    q: undefined,
    category: undefined,
    tag: normalized,
    model: undefined,
    page: 1,
    limit,
    sort: "newest",
  });
  return rows;
}

export async function listPending() {
  return db
    .select()
    .from(entries)
    .where(eq(entries.status, "pending"))
    .orderBy(asc(entries.createdAt));
}

/**
 * Admin-facing approved list (includes fixtures).
 * For public sitemap / homepage, use listPublicApproved.
 */
export async function listApproved(limit = 50) {
  return db
    .select()
    .from(entries)
    .where(eq(entries.status, "approved"))
    .orderBy(desc(entries.createdAt))
    .limit(limit);
}

/** Approved entries for public surfaces (fixtures hidden in production). */
export async function listPublicApproved(limit = 50) {
  const conditions: SQL[] = [eq(entries.status, "approved")];
  applyPublicFixtureFilter(conditions);
  return db
    .select()
    .from(entries)
    .where(and(...conditions))
    .orderBy(desc(entries.createdAt))
    .limit(limit);
}

export async function setEntryStatus(
  id: string,
  status: "approved" | "rejected",
  reviewedBy: string,
) {
  const [updated] = await db
    .update(entries)
    .set({
      status,
      reviewedAt: new Date(),
      reviewedBy,
    })
    .where(eq(entries.id, id))
    .returning();
  return updated ?? null;
}

export async function recentApproved(limit = 6) {
  return listPublicApproved(limit);
}

export async function countByStatus() {
  const rows = await db
    .select({
      status: entries.status,
      count: dsql<number>`count(*)::int`,
    })
    .from(entries)
    .groupBy(entries.status);
  const map: Record<string, number> = {
    pending: 0,
    approved: 0,
    rejected: 0,
  };
  for (const row of rows) map[row.status] = row.count;
  return map;
}

export async function countFixtures() {
  const [row] = await db
    .select({ count: dsql<number>`count(*)::int` })
    .from(entries)
    .where(eq(entries.isFixture, true));
  return row?.count ?? 0;
}

export async function listRejected(limit = 50) {
  return db
    .select()
    .from(entries)
    .where(eq(entries.status, "rejected"))
    .orderBy(desc(entries.reviewedAt))
    .limit(limit);
}

export async function listFixtures(limit = 50) {
  return db
    .select()
    .from(entries)
    .where(eq(entries.isFixture, true))
    .orderBy(desc(entries.createdAt))
    .limit(limit);
}

export async function latestPendingAt(): Promise<Date | null> {
  const [row] = await db
    .select({ createdAt: entries.createdAt })
    .from(entries)
    .where(eq(entries.status, "pending"))
    .orderBy(desc(entries.createdAt))
    .limit(1);
  return row?.createdAt ?? null;
}

export async function getEntryById(id: string) {
  const [row] = await db
    .select()
    .from(entries)
    .where(eq(entries.id, id))
    .limit(1);
  return row ?? null;
}
