import { and, asc, inArray, lte, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as databaseSchema from "~/lib/database/schema";
import { llmCacheEntries } from "~/lib/database/schema";

const ROWS_PER_DELETE = 100;
const MAX_DELETES_PER_RUN = 4;

export async function cleanupExpiredLlmCache(
  db: DrizzleD1Database<typeof databaseSchema>,
  cutoff: Date,
) {
  const expired = lte(llmCacheEntries.expiresAt, cutoff);
  let deleted = 0;
  let payloadBytes = 0;
  for (let batch = 0; batch < MAX_DELETES_PER_RUN; batch++) {
    const keys = db
      .select({ cacheKey: llmCacheEntries.cacheKey })
      .from(llmCacheEntries)
      .where(expired)
      .orderBy(asc(llmCacheEntries.expiresAt), asc(llmCacheEntries.cacheKey))
      .limit(ROWS_PER_DELETE);
    // Selection and deletion share a SQL statement. Re-read expiry in the
    // delete predicate; a revalidated or non-expiring row is never eligible.
    const rows = await db
      .delete(llmCacheEntries)
      .where(and(expired, inArray(llmCacheEntries.cacheKey, keys)))
      .returning({
        bytes: sql<number>`length(cast(${llmCacheEntries.payload} as blob))`,
      });
    deleted += rows.length;
    payloadBytes += rows.reduce((sum, row) => sum + row.bytes, 0);
    if (rows.length < ROWS_PER_DELETE) break;
  }
  const [oldest] = await db
    .select({ expiresAt: llmCacheEntries.expiresAt })
    .from(llmCacheEntries)
    .where(expired)
    .orderBy(asc(llmCacheEntries.expiresAt))
    .limit(1);
  return {
    deleted,
    payloadBytes,
    oldestRemainingExpiry: oldest?.expiresAt?.toISOString() ?? null,
  };
}
