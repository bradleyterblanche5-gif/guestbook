import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { config } from "@/lib/config";

const globalForDb = globalThis as unknown as {
  postgresSql?: ReturnType<typeof postgres>;
};

function createClient() {
  return postgres(config.databaseUrl, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });
}

/**
 * Lazy client — avoid requiring DATABASE_URL at module import time during
 * `next build` page-data collection when the route is force-dynamic.
 */
function getSql(): ReturnType<typeof postgres> {
  if (!globalForDb.postgresSql) {
    globalForDb.postgresSql = createClient();
  }
  return globalForDb.postgresSql;
}

export const sql: ReturnType<typeof postgres> = new Proxy(
  {} as ReturnType<typeof postgres>,
  {
    get(_target, prop) {
      const client = getSql();
      const value = Reflect.get(client, prop, client);
      return typeof value === "function" ? value.bind(client) : value;
    },
  },
);

export const db = drizzle(sql, { schema });
