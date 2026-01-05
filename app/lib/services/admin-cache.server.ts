import { eq, lte, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { llmCacheEntries } from "~/lib/database/schema";

export type LlmCacheNamespaceStats = {
  namespace: string;
  entryCount: number;
  expiredCount: number;
  totalBytes: number;
  lastUpdatedAt: Date | null;
  nextExpiryAt: Date | null;
};

export type LlmCacheTotals = {
  entryCount: number;
  expiredCount: number;
  totalBytes: number;
  namespaceCount: number;
};

export async function getLlmCacheStats(now = new Date()): Promise<{
  namespaces: LlmCacheNamespaceStats[];
  totals: LlmCacheTotals;
}> {
  const nowParam = sql.param(now, llmCacheEntries.expiresAt);

  const namespaces = await db
    .select({
      namespace: llmCacheEntries.namespace,
      entryCount: sql<number>`count(*)`,
      expiredCount: sql<number>`sum(
        CASE
          WHEN ${llmCacheEntries.expiresAt} IS NOT NULL
            AND ${llmCacheEntries.expiresAt} <= ${nowParam}
          THEN 1
          ELSE 0
        END
      )`,
      totalBytes: sql<number>`sum(length(${llmCacheEntries.payload}))`,
      lastUpdatedAt:
        sql<Date | null>`MAX(${llmCacheEntries.updatedAt})`.mapWith(
          llmCacheEntries.updatedAt,
        ),
      nextExpiryAt: sql<Date | null>`MIN(
        CASE
          WHEN ${llmCacheEntries.expiresAt} IS NOT NULL
            AND ${llmCacheEntries.expiresAt} > ${nowParam}
          THEN ${llmCacheEntries.expiresAt}
        END
      )`.mapWith(llmCacheEntries.expiresAt),
    })
    .from(llmCacheEntries)
    .groupBy(llmCacheEntries.namespace)
    .orderBy(llmCacheEntries.namespace);

  const totalsRow = await db
    .select({
      entryCount: sql<number>`count(*)`,
      expiredCount: sql<number>`sum(
        CASE
          WHEN ${llmCacheEntries.expiresAt} IS NOT NULL
            AND ${llmCacheEntries.expiresAt} <= ${nowParam}
          THEN 1
          ELSE 0
        END
      )`,
      totalBytes: sql<number>`sum(length(${llmCacheEntries.payload}))`,
    })
    .from(llmCacheEntries);

  const totalsValue = totalsRow.at(0);

  return {
    namespaces: namespaces.map((namespace) => ({
      namespace: namespace.namespace,
      entryCount: Number(namespace.entryCount ?? 0),
      expiredCount: Number(namespace.expiredCount ?? 0),
      totalBytes: Number(namespace.totalBytes ?? 0),
      lastUpdatedAt: namespace.lastUpdatedAt ?? null,
      nextExpiryAt: namespace.nextExpiryAt ?? null,
    })),
    totals: {
      entryCount: Number(totalsValue?.entryCount ?? 0),
      expiredCount: Number(totalsValue?.expiredCount ?? 0),
      totalBytes: Number(totalsValue?.totalBytes ?? 0),
      namespaceCount: namespaces.length,
    },
  };
}

export async function purgeLlmCacheNamespace(
  namespace: string,
): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(llmCacheEntries)
    .where(eq(llmCacheEntries.namespace, namespace));

  await db
    .delete(llmCacheEntries)
    .where(eq(llmCacheEntries.namespace, namespace));

  return Number(rows.at(0)?.count ?? 0);
}

export async function purgeExpiredLlmCacheEntries(
  now = new Date(),
): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(llmCacheEntries)
    .where(lte(llmCacheEntries.expiresAt, now));

  await db.delete(llmCacheEntries).where(lte(llmCacheEntries.expiresAt, now));

  return Number(rows.at(0)?.count ?? 0);
}

export async function purgeAllLlmCacheEntries(): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(llmCacheEntries);

  await db.delete(llmCacheEntries);

  return Number(rows.at(0)?.count ?? 0);
}
