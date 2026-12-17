import { and, eq, isNull, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { clinicalTrialMatches } from "~/lib/database/schema";
import {
  serializeTrialRanking,
  type TrialRankingPolicy,
} from "~/lib/trial-ranking-evidence";
import type { ClinicalTrial, TrialAssessment } from "./types";

export type InsertClinicalTrialMatch = typeof clinicalTrialMatches.$inferInsert;

export function createTrialMatchRecord({
  patientId,
  trial,
  assessment,
  rankingScore,
  contextHash,
  promptVersion,
  schemaVersion,
  resultSetId,
  policy,
}: {
  patientId: string;
  trial: ClinicalTrial;
  assessment: TrialAssessment;
  rankingScore: number;
  contextHash: string;
  promptVersion: number;
  schemaVersion: number;
  resultSetId?: string;
  policy?: TrialRankingPolicy;
}): InsertClinicalTrialMatch {
  const now = new Date();
  return {
    id: crypto.randomUUID(),
    patientId,
    nctId: trial.nct_id.trim().toUpperCase(),
    trialTitle: trial.title,
    phase: trial.phase,
    trialStatus: trial.status,
    sponsor: trial.sponsor,
    location: trial.location,
    decision: assessment.decision,
    rankingScore,
    rationale: assessment.rationale,
    matchedCriteria: JSON.stringify(assessment.matched_criteria),
    missingInformation: JSON.stringify(assessment.missing_information),
    criteriaAssessments: assessment.criteria_assessments
      ? JSON.stringify(assessment.criteria_assessments)
      : null,
    scoreBreakdown: serializeTrialRanking(
      assessment.score_breakdown,
      trial.sites,
      policy,
    ),
    promptVersion,
    schemaVersion,
    registryUpdatedAt:
      trial.registryUpdatedAt &&
      !Number.isNaN(Date.parse(trial.registryUpdatedAt))
        ? new Date(trial.registryUpdatedAt)
        : null,
    contextHash,
    resultSetId: resultSetId ?? null,
    matchedAt: now,
    createdAt: now,
  };
}

export async function replaceTrialMatches(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
  records: InsertClinicalTrialMatch[],
  versions: {
    promptVersion: number;
    schemaVersion: number;
    contextHash: string;
    resultSetId?: string;
  },
): Promise<void> {
  const dedupedByNct = new Map<string, InsertClinicalTrialMatch>();

  for (const record of records) {
    const normalizedNctId = record.nctId.trim().toUpperCase();
    const normalizedRecord = {
      ...record,
      nctId: normalizedNctId,
    };
    const existing = dedupedByNct.get(normalizedNctId);
    if (
      !existing ||
      normalizedRecord.rankingScore > existing.rankingScore ||
      (normalizedRecord.rankingScore === existing.rankingScore &&
        normalizedRecord.matchedAt > existing.matchedAt)
    ) {
      dedupedByNct.set(normalizedNctId, normalizedRecord);
    }
  }

  const dedupedRecords = Array.from(dedupedByNct.values());
  const resultSetPredicate = versions.resultSetId
    ? eq(clinicalTrialMatches.resultSetId, versions.resultSetId)
    : isNull(clinicalTrialMatches.resultSetId);
  const conflictTarget = versions.resultSetId
    ? [
        clinicalTrialMatches.patientId,
        clinicalTrialMatches.nctId,
        clinicalTrialMatches.resultSetId,
      ]
    : [
        clinicalTrialMatches.patientId,
        clinicalTrialMatches.nctId,
        clinicalTrialMatches.contextHash,
        clinicalTrialMatches.promptVersion,
        clinicalTrialMatches.schemaVersion,
      ];
  const conflictTargetWhere = versions.resultSetId
    ? sql`${clinicalTrialMatches.resultSetId} IS NOT NULL`
    : sql`${clinicalTrialMatches.resultSetId} IS NULL`;

  if (dedupedRecords.length === 0) {
    await db
      .delete(clinicalTrialMatches)
      .where(
        and(
          eq(clinicalTrialMatches.patientId, patientId),
          eq(clinicalTrialMatches.contextHash, versions.contextHash),
          eq(clinicalTrialMatches.promptVersion, versions.promptVersion),
          eq(clinicalTrialMatches.schemaVersion, versions.schemaVersion),
          resultSetPredicate,
        ),
      );
    return;
  }

  for (const record of dedupedRecords) {
    await db
      .insert(clinicalTrialMatches)
      .values(record)
      .onConflictDoUpdate({
        target: conflictTarget,
        targetWhere: conflictTargetWhere,
        set: {
          id: sql`excluded.id`,
          trialTitle: sql`excluded.trial_title`,
          phase: sql`excluded.phase`,
          trialStatus: sql`excluded.trial_status`,
          sponsor: sql`excluded.sponsor`,
          location: sql`excluded.location`,
          decision: sql`excluded.decision`,
          rankingScore: sql`excluded.ranking_score`,
          rationale: sql`excluded.rationale`,
          matchedCriteria: sql`excluded.matched_criteria`,
          missingInformation: sql`excluded.missing_information`,
          criteriaAssessments: sql`excluded.criteria_assessments`,
          scoreBreakdown: sql`excluded.score_breakdown`,
          registryUpdatedAt: sql`excluded.registry_updated_at`,
          contextHash: sql`excluded.context_hash`,
          matchedAt: sql`excluded.matched_at`,
          createdAt: sql`excluded.created_at`,
          resultSetId: sql`excluded.result_set_id`,
        },
      });
  }

  const incomingNctIds = new Set(
    dedupedRecords.map((record) => record.nctId.trim().toUpperCase()),
  );
  const existingRows = await db
    .select({
      id: clinicalTrialMatches.id,
      nctId: clinicalTrialMatches.nctId,
    })
    .from(clinicalTrialMatches)
    .where(
      and(
        eq(clinicalTrialMatches.patientId, patientId),
        eq(clinicalTrialMatches.contextHash, versions.contextHash),
        eq(clinicalTrialMatches.promptVersion, versions.promptVersion),
        eq(clinicalTrialMatches.schemaVersion, versions.schemaVersion),
        resultSetPredicate,
      ),
    );
  const staleIds = existingRows
    .filter((row) => !incomingNctIds.has(row.nctId.trim().toUpperCase()))
    .map((row) => row.id);

  for (const staleId of staleIds) {
    await db
      .delete(clinicalTrialMatches)
      .where(
        and(
          eq(clinicalTrialMatches.patientId, patientId),
          eq(clinicalTrialMatches.id, staleId),
        ),
      );
  }
}
