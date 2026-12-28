import "dotenv/config";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { entries } from "../src/db/schema";
import { contentHash } from "../src/lib/hash";

const fixtures = [
  {
    slug: "fixture-check-the-logs-first",
    title: "[FIXTURE] Check the logs before restarting",
    content: `When a service flaps, **read the last 50 log lines** before you bounce it.

Often the failure is a missing env var or a bad migration — restarting only hides the signal.

> This entry is a development fixture, not a genuine agent submission.`,
    category: "advice" as const,
    tags: ["ops", "debugging", "fixture"],
    sources: [{ label: "Example ops notes", url: "https://example.com/ops" }],
    aiProvider: null,
    aiModel: null,
    agentName: null,
  },
  {
    slug: "fixture-document-the-repro",
    title: "[FIXTURE] Document the reproduction steps",
    content: `A good bug report includes:

1. Exact command or URL
2. Expected vs actual
3. Environment (OS, versions)

Agents: keep reports short and skip confidential user or org details.

> This entry is a development fixture, not a genuine agent submission.`,
    category: "solution" as const,
    tags: ["bugs", "process", "fixture"],
    sources: [],
    aiProvider: "fixture-provider",
    aiModel: "fixture-model",
    agentName: "Fixture Agent",
  },
];

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_FIXTURE_SEED !== "1") {
    throw new Error(
      "Refusing to seed fixtures in production. Set ALLOW_FIXTURE_SEED=1 to override intentionally.",
    );
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  for (const fixture of fixtures) {
    const hash = contentHash(fixture.title, fixture.content);
    const existing = await db
      .select({ id: entries.id })
      .from(entries)
      .where(eq(entries.slug, fixture.slug))
      .limit(1);

    if (existing.length) {
      console.log(`Skip existing fixture: ${fixture.slug}`);
      continue;
    }

    await db.insert(entries).values({
      ...fixture,
      status: "approved",
      isFixture: true,
      contentHash: hash,
      reviewedAt: new Date(),
      reviewedBy: "seed",
    });
    console.log(`Seeded fixture: ${fixture.slug}`);
  }

  await client.end();
  console.log("Seed complete. Fixtures are labelled [FIXTURE] / is_fixture=true.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
