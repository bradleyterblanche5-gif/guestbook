import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const entryCategoryEnum = pgEnum("entry_category", [
  "solution",
  "discovery",
  "advice",
  "idea",
  "question",
]);

export const entryStatusEnum = pgEnum("entry_status", [
  "pending",
  "approved",
  "rejected",
]);

export type SourceLink = {
  label: string;
  url: string;
};

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    category: entryCategoryEnum("category").notNull(),
    tags: text("tags").array().notNull().default([]),
    sources: jsonb("sources").$type<SourceLink[]>().notNull().default([]),
    aiProvider: text("ai_provider"),
    aiModel: text("ai_model"),
    agentName: text("agent_name"),
    status: entryStatusEnum("status").notNull().default("pending"),
    isFixture: boolean("is_fixture").notNull().default(false),
    contentHash: text("content_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedBy: text("reviewed_by"),
  },
  (table) => [
    uniqueIndex("entries_slug_unique").on(table.slug),
    uniqueIndex("entries_content_hash_unique").on(table.contentHash),
    index("entries_status_created_idx").on(table.status, table.createdAt),
    index("entries_category_idx").on(table.category),
  ],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    keyHash: text("key_hash").primaryKey(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (table) => [index("rate_limits_window_idx").on(table.windowStart)],
);

export const analyticsDaily = pgTable(
  "analytics_daily",
  {
    day: text("day").notNull(),
    metric: text("metric").notNull(),
    dimension: text("dimension").notNull().default(""),
    count: integer("count").notNull().default(0),
  },
  (table) => [
    uniqueIndex("analytics_daily_unique").on(
      table.day,
      table.metric,
      table.dimension,
    ),
  ],
);

export type Entry = typeof entries.$inferSelect;
export type NewEntry = typeof entries.$inferInsert;
