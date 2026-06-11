import { and, eq, inArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import { clinicalTrialMatches } from "~/lib/database/schema";
import type { ClinicalTrial, TrialAssessment } from "./types";

export type InsertClinicalTrialMatch = typeof clinicalTrialMatches.$inferInsert;

export function createTrialMatchRecord({
  patientId,
  trial,
  assessment,
  rankingScore,
  contextHash,
}: {
  patientId: string;
  trial: ClinicalTrial;
  assessment: TrialAssessment;
  rankingScore: number;
  contextHash: string;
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
    contextHash,
    matchedAt: now,
    createdAt: now,
  };
}

export async function replaceTrialMatches(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
  records: InsertClinicalTrialMatch[],
): Promise<void> {
  const D1_BATCH_SIZE = 5;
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

  if (dedupedRecords.length === 0) {
    await db
      .delete(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));
    return;
  }

  for (let i = 0; i < dedupedRecords.length; i += D1_BATCH_SIZE) {
    const batch = dedupedRecords.slice(i, i + D1_BATCH_SIZE);
    await db
      .insert(clinicalTrialMatches)
      .values(batch)
      .onConflictDoUpdate({
        target: [clinicalTrialMatches.patientId, clinicalTrialMatches.nctId],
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
          contextHash: sql`excluded.context_hash`,
          matchedAt: sql`excluded.matched_at`,
          createdAt: sql`excluded.created_at`,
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
    .where(eq(clinicalTrialMatches.patientId, patientId));
  const staleIds = existingRows
    .filter((row) => !incomingNctIds.has(row.nctId.trim().toUpperCase()))
    .map((row) => row.id);

  for (let i = 0; i < staleIds.length; i += D1_BATCH_SIZE) {
    const batch = staleIds.slice(i, i + D1_BATCH_SIZE);
    await db
      .delete(clinicalTrialMatches)
      .where(
        and(
          eq(clinicalTrialMatches.patientId, patientId),
          inArray(clinicalTrialMatches.id, batch),
        ),
      );
  }
}
