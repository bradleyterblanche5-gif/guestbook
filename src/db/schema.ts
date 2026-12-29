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

/**
 * Bounded event feed (~30d retention). Privacy: no raw IP, no full UA,
 * referrer domain only, no bodies / cookies / credentials.
 */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    eventType: text("event_type").notNull(),
    path: text("path").notNull().default(""),
    referrerDomain: text("referrer_domain").notNull().default(""),
    trafficSource: text("traffic_source").notNull().default(""),
    crawlerSig: text("crawler_sig").notNull().default(""),
    outcome: text("outcome").notNull().default(""),
    entryId: uuid("entry_id"),
    isTest: boolean("is_test").notNull().default(false),
    isHistorical: boolean("is_historical").notNull().default(false),
  },
  (table) => [
    index("analytics_events_created_idx").on(table.createdAt),
    index("analytics_events_type_idx").on(table.eventType),
  ],
);

/** Aggregated search subject/filter popularity — never raw free-text queries. */
export const analyticsSearch = pgTable(
  "analytics_search",
  {
    day: text("day").notNull(),
    kind: text("kind").notNull(),
    subject: text("subject").notNull(),
    hits: integer("hits").notNull().default(0),
    emptyResults: integer("empty_results").notNull().default(0),
  },
  (table) => [
    uniqueIndex("analytics_search_unique").on(
      table.day,
      table.kind,
      table.subject,
    ),
  ],
);

export type Entry = typeof entries.$inferSelect;
export type NewEntry = typeof entries.$inferInsert;
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
