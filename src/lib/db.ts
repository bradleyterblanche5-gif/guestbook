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

export const sql = globalForDb.postgresSql ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForDb.postgresSql = sql;
}

export const db = drizzle(sql, { schema });
