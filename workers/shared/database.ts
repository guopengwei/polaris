import { type DrizzleD1Database, drizzle } from "drizzle-orm/d1";
import * as schema from "~/lib/database/schema";
import { getDatabaseBinding } from "./bindings";
import { fenceExecutionDatabase } from "./llm-jobs/fenced-database";
import type { LlmJobWriteGuard } from "./llm-jobs/types";

const dbCache = new WeakMap<D1Database, DrizzleD1Database<typeof schema>>();

export function getWorkerDb(
  env: Env,
  guard?: LlmJobWriteGuard | null,
): DrizzleD1Database<typeof schema> {
  const binding = getDatabaseBinding(env);
  const existing = dbCache.get(binding);
  if (existing) {
    return guard ? fenceExecutionDatabase(existing, guard) : existing;
  }
  const db = drizzle(binding, { schema });
  dbCache.set(binding, db);
  return guard ? fenceExecutionDatabase(db, guard) : db;
}
