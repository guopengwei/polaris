import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { clinicalTrialMatches, trialMatchingJobs } from "~/lib/database/schema";
import { readTrialRanking } from "~/lib/trial-ranking-evidence";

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

export function completedTrialPublication(
  db: Database,
  patientId: string,
  selectedId?: string,
) {
  return db.query.trialMatchingJobs.findFirst({
    where: and(
      eq(trialMatchingJobs.patientId, patientId),
      eq(trialMatchingJobs.status, "completed"),
      selectedId ? eq(trialMatchingJobs.id, selectedId) : undefined,
    ),
    orderBy: [desc(trialMatchingJobs.completedAt), sql`rowid DESC`],
  });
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
    .orderBy(
      desc(clinicalTrialMatches.rankingScore),
      clinicalTrialMatches.nctId,
      clinicalTrialMatches.id,
    );

  if (publication.matchCount === 0) return [];
  if (scoped.length > 0)
    return scoped.length === publication.matchCount ? scoped : [];
  if (!qualifiesForLegacyFallback(publication)) return [];

  const [anyScoped] = await db
    .select({ id: clinicalTrialMatches.id })
    .from(clinicalTrialMatches)
    .where(and(scope, isNotNull(clinicalTrialMatches.resultSetId)))
    .limit(1);
  if (anyScoped) return [];

  const legacy = await db
    .select()
    .from(clinicalTrialMatches)
    .where(and(scope, isNull(clinicalTrialMatches.resultSetId)))
    .orderBy(
      desc(clinicalTrialMatches.rankingScore),
      clinicalTrialMatches.nctId,
      clinicalTrialMatches.id,
    );
  return legacy.length === publication.matchCount ? legacy : [];
}

/** Validate source identity both before reserving payment and before work. */
export async function loadTrialReassessmentSource(
  db: Database,
  input: {
    trialId: string;
    nctId: string;
    patientId: string;
    snapshotId?: string;
    contextHash: string;
    promptVersion: number;
    schemaVersion: number;
    language: string;
  },
) {
  const [match, latest] = await Promise.all([
    db.query.clinicalTrialMatches.findFirst({
      where: and(
        eq(clinicalTrialMatches.patientId, input.patientId),
        eq(clinicalTrialMatches.id, input.trialId),
        eq(clinicalTrialMatches.contextHash, input.contextHash),
        eq(clinicalTrialMatches.promptVersion, input.promptVersion),
        eq(clinicalTrialMatches.schemaVersion, input.schemaVersion),
      ),
    }),
    completedTrialPublication(db, input.patientId),
  ]);
  if (
    !match ||
    match.nctId.trim().toUpperCase() !== input.nctId.trim().toUpperCase() ||
    match.resultSetId !== (latest?.id ?? null) ||
    (latest &&
      (latest.snapshotId !== input.snapshotId ||
        latest.language !== input.language ||
        latest.contextHash !== input.contextHash ||
        latest.promptVersion !== input.promptVersion ||
        latest.schemaVersion !== input.schemaVersion))
  )
    return null;
  const policy = readTrialRanking(match.scoreBreakdown)?.policy;
  if (!policy?.searchTerms.condition.trim()) return null;
  return { match, latest, policy };
}
