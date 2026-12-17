import { and, asc, eq, ne, notInArray, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  trialCandidateAssessments,
  trialCandidateReviewDispositions,
  user,
} from "~/lib/database/schema";

import type { TrialCandidateAssessment } from "./contracts";

// New releases set the lifecycle atomically on the publication row. Keep
// excluding legacy shadow rows even if release/owner flags change.
export function releasedAssessmentFilter() {
  return and(
    ne(trialCandidateAssessments.lifecycle, "shadow"),
    notInArray(
      trialCandidateAssessments.id,
      sql`(SELECT assessment_id FROM trial_candidate_shadow_runs)`,
    ),
  );
}

export interface ReviewDispositionEvent {
  id: string;
  idempotencyKey: string;
  assessmentId: string;
  patientId: string;
  actorId: string;
  actorRole: "clinician";
  candidateId: string | null;
  eventType: "disposition" | "evidence-correction";
  disposition: string;
  reason: string;
  correction: {
    evidenceId: string;
    proposedValue: string;
    proposedVerification: "verified" | "patient-reported" | "unverified";
  } | null;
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

async function persistTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  assessment: TrialCandidateAssessment,
  mode: "shadow" | "active" = "active",
): Promise<void> {
  const payload = JSON.stringify(assessment);
  // Leave headroom in D1 for the remaining row fields. Reject before
  // publication rather than truncating source text or candidate evidence.
  if (new TextEncoder().encode(payload).byteLength > 1_800_000)
    throw new Error("trial-assessment-inline-payload-too-large");
  parseAssessment(payload);
  const payloadDigest = await digestPayload(payload);
  await db
    .insert(trialCandidateAssessments)
    .values({
      id: assessment.id,
      supersedesAssessmentId: assessment.supersedesAssessmentId,
      patientId: assessment.patientId,
      snapshotId: assessment.snapshotId,
      contractVersion: assessment.contractVersion,
      lifecycle: mode === "shadow" ? "shadow" : assessment.lifecycle,
      payload,
      payloadDigest,
      createdAt: new Date(assessment.createdAt),
    })
    .onConflictDoNothing();
  const persisted = await db.query.trialCandidateAssessments.findFirst({
    where: eq(trialCandidateAssessments.id, assessment.id),
  });
  if (
    !persisted ||
    (persisted.lifecycle === "shadow") !== (mode === "shadow") ||
    persisted.payloadDigest !== payloadDigest
  ) {
    throw new Error(`trial-assessment-persistence-conflict:${assessment.id}`);
  }
}

export async function saveTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  assessment: TrialCandidateAssessment,
  mode: "shadow" | "active" = "active",
): Promise<void> {
  if (assessment.supersedesAssessmentId) {
    throw new Error("reassessment-requires-lineage-save");
  }
  await persistTrialCandidateAssessment(db, assessment, mode);
}

export async function saveReassessmentVersion(
  db: DrizzleD1Database<typeof schema>,
  input: {
    previousAssessmentId: string;
    assessment: TrialCandidateAssessment;
  },
): Promise<void> {
  if (input.assessment.supersedesAssessmentId !== input.previousAssessmentId) {
    throw new Error("reassessment-lineage-mismatch");
  }
  if (input.assessment.id === input.previousAssessmentId) {
    throw new Error("reassessment-requires-new-immutable-id");
  }
  const previous = await getTrialCandidateAssessment(db, {
    assessmentId: input.previousAssessmentId,
    patientId: input.assessment.patientId,
    enabled: true,
  });
  if (!previous) throw new Error("superseded-assessment-not-found");
  if (previous.lifecycle === "legacy") {
    throw new Error("legacy-assessment-isolation");
  }
  await persistTrialCandidateAssessment(db, input.assessment);
}

export async function getTrialCandidateAssessment(
  db: DrizzleD1Database<typeof schema>,
  input: { assessmentId: string; patientId: string; enabled: boolean },
): Promise<TrialCandidateAssessment | null> {
  if (!input.enabled) return null;
  const row = await db.query.trialCandidateAssessments.findFirst({
    where: and(
      releasedAssessmentFilter(),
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
  const successor = await db.query.trialCandidateAssessments.findFirst({
    where: and(
      releasedAssessmentFilter(),
      eq(trialCandidateAssessments.supersedesAssessmentId, assessment.id),
      eq(trialCandidateAssessments.patientId, assessment.patientId),
    ),
  });
  if (successor && assessment.lifecycle !== "legacy") {
    return { ...assessment, lifecycle: "superseded" };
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
    eventType: row.eventType,
    disposition: row.disposition,
    reason: row.reason,
    correction: row.correctionJson
      ? (JSON.parse(row.correctionJson) as ReviewDispositionEvent["correction"])
      : null,
    priorEventId: row.priorEventId,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function appendReviewDisposition(
  db: DrizzleD1Database<typeof schema>,
  event: ReviewDispositionEvent,
  options: { assessment?: TrialCandidateAssessment } = {},
): Promise<ReviewDispositionEvent> {
  if (
    !event.reason.trim() ||
    event.actorRole !== "clinician" ||
    (event.eventType === "evidence-correction" &&
      (!event.correction?.evidenceId || !event.correction.proposedValue)) ||
    (event.eventType === "disposition" && event.correction !== null)
  ) {
    throw new Error("invalid-review-disposition");
  }
  const actor = await db.query.user.findFirst({
    where: eq(user.id, event.actorId),
  });
  if (!actor || !["admin", "caregiver_oncologist"].includes(actor.role ?? "")) {
    throw new Error("review-disposition-actor-denied");
  }
  const assessment =
    options.assessment ??
    (await getTrialCandidateAssessment(db, {
      assessmentId: event.assessmentId,
      patientId: event.patientId,
      enabled: true,
    }));
  if (!assessment) throw new Error("assessment-not-found");
  if (event.eventType === "evidence-correction" && event.correction) {
    const evidenceIds = new Set([
      ...assessment.patientSnapshot.evidence.map((evidence) => evidence.id),
      ...assessment.registryVersions.flatMap((version) => [
        version.id,
        ...version.criteria.map((criterion) => criterion.id),
        ...version.diseaseAnnotations.map((annotation) => annotation.evidence),
        ...version.interventions.map((intervention) => intervention.provenance),
        ...version.sites.flatMap((site) => [
          site.id,
          ...(site.remoteEvidence ? [site.remoteEvidence] : []),
          ...site.contacts.flatMap((contact) =>
            contact.id ? [contact.id] : [],
          ),
        ]),
      ]),
    ]);
    if (!evidenceIds.has(event.correction.evidenceId)) {
      throw new Error("review-disposition-evidence-invalid");
    }
  }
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
    const successor = await db.query.trialCandidateReviewDispositions.findFirst(
      {
        where: and(
          eq(trialCandidateReviewDispositions.priorEventId, event.priorEventId),
          eq(trialCandidateReviewDispositions.assessmentId, event.assessmentId),
        ),
      },
    );
    if (successor && successor.idempotencyKey !== event.idempotencyKey) {
      throw new Error("review-disposition-concurrency-conflict");
    }
  }
  await db
    .insert(trialCandidateReviewDispositions)
    .values({
      id: event.id,
      idempotencyKey: event.idempotencyKey,
      assessmentId: event.assessmentId,
      patientId: event.patientId,
      actorId: event.actorId,
      actorRole: event.actorRole,
      candidateId: event.candidateId,
      eventType: event.eventType,
      disposition: event.disposition,
      reason: event.reason,
      correctionJson: event.correction
        ? JSON.stringify(event.correction)
        : null,
      priorEventId: event.priorEventId,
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
    persisted.eventType !== event.eventType ||
    persisted.disposition !== event.disposition ||
    persisted.reason !== event.reason ||
    persisted.correctionJson !==
      (event.correction ? JSON.stringify(event.correction) : null) ||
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
