import { and, asc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  trialCandidateAssessments,
  trialCandidateReviewDispositions,
  user,
} from "~/lib/database/schema";

import type { TrialCandidateAssessment } from "./contracts";

export interface ReviewDispositionEvent {
  id: string;
  idempotencyKey: string;
  assessmentId: string;
  patientId: string;
  actorId: string;
  actorRole: "clinician";
  candidateId: string | null;
  disposition: string;
  reason: string;
  priorEventId: string | null;
  createdAt: string;
}

function parseAssessment(payload: string): TrialCandidateAssessment {
  const value = JSON.parse(payload) as Partial<TrialCandidateAssessment>;
  if (
    !value.id ||
    !value.patientId ||
    !value.snapshotId ||
    !value.contractVersion?.startsWith("trial-candidate-assessment/") ||
    !Array.isArray(value.candidates) ||
    !Array.isArray(value.coverage) ||
    !value.patientSnapshot ||
    !Array.isArray(value.registryVersions)
  ) {
    throw new Error("invalid-persisted-trial-candidate-assessment");
  }
  return value as TrialCandidateAssessment;
}

async function digestPayload(payload: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(payload),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function saveTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  assessment: TrialCandidateAssessment,
): Promise<void> {
  const payload = JSON.stringify(assessment);
  parseAssessment(payload);
  await db.insert(trialCandidateAssessments).values({
    id: assessment.id,
    patientId: assessment.patientId,
    snapshotId: assessment.snapshotId,
    contractVersion: assessment.contractVersion,
    lifecycle: assessment.lifecycle,
    payload,
    payloadDigest: await digestPayload(payload),
    createdAt: new Date(assessment.createdAt),
  });
}

export async function getTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: { assessmentId: string; patientId: string; enabled: boolean },
): Promise<TrialCandidateAssessment | null> {
  if (!input.enabled) return null;
  const row = await db.query.trialCandidateAssessments.findFirst({
    where: and(
      eq(trialCandidateAssessments.id, input.assessmentId),
      eq(trialCandidateAssessments.patientId, input.patientId),
    ),
  });
  if (!row) return null;
  const actualDigest = await digestPayload(row.payload);
  if (actualDigest !== row.payloadDigest) {
    throw new Error("trial-candidate-assessment-integrity-failure");
  }
  const assessment = parseAssessment(row.payload);
  if (
    assessment.id !== row.id ||
    assessment.patientId !== row.patientId ||
    assessment.snapshotId !== row.snapshotId ||
    assessment.contractVersion !== row.contractVersion
  ) {
    throw new Error("trial-candidate-assessment-envelope-mismatch");
  }
  return assessment;
}

function rowToDisposition(
  row: typeof trialCandidateReviewDispositions.$inferSelect,
): ReviewDispositionEvent {
  if (row.actorRole !== "clinician") {
    throw new Error("invalid-review-disposition-role");
  }
  return {
    id: row.id,
    idempotencyKey: row.idempotencyKey,
    assessmentId: row.assessmentId,
    patientId: row.patientId,
    actorId: row.actorId,
    actorRole: row.actorRole,
    candidateId: row.candidateId,
    disposition: row.disposition,
    reason: row.reason,
    priorEventId: row.priorEventId,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function appendReviewDisposition(
  db: DrizzleD1Database<typeof schema>,
  event: ReviewDispositionEvent,
): Promise<ReviewDispositionEvent> {
  if (!event.reason.trim() || event.actorRole !== "clinician") {
    throw new Error("invalid-review-disposition");
  }
  const actor = await db.query.user.findFirst({
    where: eq(user.id, event.actorId),
  });
  if (!actor || !["admin", "caregiver_oncologist"].includes(actor.role ?? "")) {
    throw new Error("review-disposition-actor-denied");
  }
  const assessment = await getTrialCandidateAssessment(db, {
    assessmentId: event.assessmentId,
    patientId: event.patientId,
    enabled: true,
  });
  if (!assessment) throw new Error("assessment-not-found");
  if (
    event.candidateId &&
    !assessment.candidates.some(
      (candidate) => candidate.id === event.candidateId,
    )
  ) {
    throw new Error("review-disposition-candidate-invalid");
  }
  if (event.priorEventId) {
    const prior = await db.query.trialCandidateReviewDispositions.findFirst({
      where: and(
        eq(trialCandidateReviewDispositions.id, event.priorEventId),
        eq(trialCandidateReviewDispositions.assessmentId, event.assessmentId),
        eq(trialCandidateReviewDispositions.patientId, event.patientId),
      ),
    });
    if (!prior) throw new Error("review-disposition-lineage-invalid");
  }
  await db
    .insert(trialCandidateReviewDispositions)
    .values({
      ...event,
      createdAt: new Date(event.createdAt),
    })
    .onConflictDoNothing({
      target: trialCandidateReviewDispositions.idempotencyKey,
    });
  const persisted = await db.query.trialCandidateReviewDispositions.findFirst({
    where: eq(
      trialCandidateReviewDispositions.idempotencyKey,
      event.idempotencyKey,
    ),
  });
  if (!persisted) throw new Error("review-disposition-persistence-failed");
  if (
    persisted.assessmentId !== event.assessmentId ||
    persisted.patientId !== event.patientId ||
    persisted.actorId !== event.actorId ||
    persisted.candidateId !== event.candidateId ||
    persisted.disposition !== event.disposition ||
    persisted.reason !== event.reason ||
    persisted.priorEventId !== event.priorEventId
  ) {
    throw new Error("review-disposition-idempotency-conflict");
  }
  return rowToDisposition(persisted);
}

export async function listReviewDispositions(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
  assessmentId: string,
): Promise<ReviewDispositionEvent[]> {
  const rows = await db
    .select()
    .from(trialCandidateReviewDispositions)
    .where(
      and(
        eq(trialCandidateReviewDispositions.patientId, patientId),
        eq(trialCandidateReviewDispositions.assessmentId, assessmentId),
      ),
    )
    .orderBy(asc(trialCandidateReviewDispositions.createdAt));
  return rows.map(rowToDisposition);
}
