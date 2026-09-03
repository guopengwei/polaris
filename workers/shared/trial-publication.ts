import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { clinicalTrialMatches } from "~/lib/database/schema";

type Database = DrizzleD1Database<typeof schema>;
type TrialMatchRow = typeof clinicalTrialMatches.$inferSelect;

export type TrialPublication = {
  readonly id: string;
  readonly patientId: string;
  readonly contextHash: string;
  readonly promptVersion: number;
  readonly schemaVersion: number;
  readonly matchCount: number;
  readonly createdAt?: Date | string | null;
};

// Migration 0048 introduced result-set ownership. Only publications created
// before that schema existed may read the old unscoped rows.
export const RESULT_SET_PUBLICATION_CUTOFF = new Date(
  "2026-08-18T07:07:37.957Z",
);

function qualifiesForLegacyFallback(publication: TrialPublication): boolean {
  if (!publication.createdAt) return false;
  const createdAt =
    publication.createdAt instanceof Date
      ? publication.createdAt
      : new Date(publication.createdAt);
  return (
    Number.isFinite(createdAt.getTime()) &&
    createdAt < RESULT_SET_PUBLICATION_CUTOFF
  );
}

/** Loads exactly one immutable trial publication, with a guarded legacy seam. */
export async function loadTrialPublicationRows(
  db: Database,
  publication: TrialPublication,
): Promise<TrialMatchRow[]> {
  const scope = and(
    eq(clinicalTrialMatches.patientId, publication.patientId),
    eq(clinicalTrialMatches.contextHash, publication.contextHash),
    eq(clinicalTrialMatches.promptVersion, publication.promptVersion),
    eq(clinicalTrialMatches.schemaVersion, publication.schemaVersion),
  );
  const scoped = await db
    .select()
    .from(clinicalTrialMatches)
    .where(and(scope, eq(clinicalTrialMatches.resultSetId, publication.id)))
    .orderBy(desc(clinicalTrialMatches.rankingScore));

  if (scoped.length > 0 || publication.matchCount === 0) return scoped;
  if (!qualifiesForLegacyFallback(publication)) return [];

  const [anyScoped] = await db
    .select({ id: clinicalTrialMatches.id })
    .from(clinicalTrialMatches)
    .where(and(scope, isNotNull(clinicalTrialMatches.resultSetId)))
    .limit(1);
  if (anyScoped) return [];

  return db
    .select()
    .from(clinicalTrialMatches)
    .where(and(scope, isNull(clinicalTrialMatches.resultSetId)))
    .orderBy(desc(clinicalTrialMatches.rankingScore));
}
