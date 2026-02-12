import { type DrizzleD1Database, drizzle } from "drizzle-orm/d1";
import * as schema from "~/lib/database/schema";
import { getDatabaseBinding } from "./bindings";

const dbCache = new WeakMap<D1Database, DrizzleD1Database<typeof schema>>();

export function getWorkerDb(env: Env): DrizzleD1Database<typeof schema> {
  const binding = getDatabaseBinding(env);
  const existing = dbCache.get(binding);
  if (existing) {
    return existing;
  }
  const db = drizzle(binding, { schema });
  dbCache.set(binding, db);
  return db;
}
