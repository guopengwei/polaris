import { type DrizzleD1Database, drizzle } from "drizzle-orm/d1";

import * as schema from "~/lib/database/schema";

const dbCache = new WeakMap<D1Database, DrizzleD1Database<typeof schema>>();

export function getWorkerDb(env: Env): DrizzleD1Database<typeof schema> {
  const existing = dbCache.get(env.DB);
  if (existing) {
    return existing;
  }
  const db = drizzle(env.DB, { schema });
  dbCache.set(env.DB, db);
  return db;
}
