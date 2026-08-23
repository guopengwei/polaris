import { and, asc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import {
  trialCriterionReviewBatchPublications,
  trialCriterionReviewEvents,
  user,
} from "~/lib/database/schema";

import { digestCanonicalJson } from "./canonical-json";
import type {
  CriterionFindingReviewState,
  FindingState,
  TrialCandidateAssessment,
} from "./contracts";
import { TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT } from "./contracts";

type Db = DrizzleD1Database<typeof schema>;

export interface CriterionReviewEvent {
  id: string;
  batchId: string;
  assessmentId: string;
  patientId: string;
  candidateId: string;
  criterionId: string;
  decision: "confirm" | "reject" | "correct";
  originalState: FindingState;
  replacementState: FindingState | null;
  reason: string;
  registryDigest: string;
  patientManifestDigest: string;
  priorEventId: string | null;
  reviewerId: string;
  idempotencyKey: string;
  createdAt: string;
}

function rowToEvent(
  row: typeof trialCriterionReviewEvents.$inferSelect,
): CriterionReviewEvent {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

function digestValue(event: CriterionReviewEvent) {
  const { id: _id, createdAt: _createdAt, ...value } = event;
  return value;
}

function publicationDigestValue(event: CriterionReviewEvent) {
  return event;
}

export async function listPublishedCriterionReviewEvents(
  db: Db,
  input: { patientId: string; assessmentId: string; candidateId?: string },
): Promise<CriterionReviewEvent[]> {
  const publications = await db
    .select()
    .from(trialCriterionReviewBatchPublications)
    .where(
      and(
        eq(trialCriterionReviewBatchPublications.patientId, input.patientId),
        eq(
          trialCriterionReviewBatchPublications.assessmentId,
          input.assessmentId,
        ),
      ),
    )
    .orderBy(asc(trialCriterionReviewBatchPublications.publishedAt));
  const visible: CriterionReviewEvent[] = [];
  for (const publication of publications) {
    if (input.candidateId && publication.candidateId !== input.candidateId) {
      continue;
    }
    const rows = await db
      .select()
      .from(trialCriterionReviewEvents)
      .where(eq(trialCriterionReviewEvents.batchId, publication.id))
      .orderBy(asc(trialCriterionReviewEvents.criterionId));
    const events = rows.map(rowToEvent);
    if (
      events.length !== publication.expectedEventCount ||
      (await digestCanonicalJson(events.map(publicationDigestValue))) !==
        publication.eventDigest
    ) {
      continue;
    }
    visible.push(...events);
  }
  return visible;
}

export async function publishCriterionReviewBatch(input: {
  db: Db;
  assessment: TrialCandidateAssessment;
  patientId: string;
  candidateId: string;
  reviewerId: string;
  idempotencyKey: string;
  reason: string;
  exceptions?: Array<{
    criterionId: string;
    decision: "reject" | "correct";
    reason: string;
    replacementState?: FindingState;
    priorEventId?: string;
  }>;
  enqueueReassessment: (message: {
    patientId: string;
    assessmentId: string;
    reviewBatchId: string;
  }) => Promise<void>;
}): Promise<CriterionReviewEvent[]> {
  if (
    input.assessment.contractVersion !==
      TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT ||
    input.assessment.patientId !== input.patientId ||
    !input.idempotencyKey.trim() ||
    !input.reason.trim()
  ) {
    throw new Error("criterion-review-invalid-batch");
  }
  const reviewer = await input.db.query.user.findFirst({
    where: eq(user.id, input.reviewerId),
  });
  if (
    !reviewer ||
    !["admin", "caregiver_oncologist"].includes(reviewer.role ?? "")
  ) {
    throw new Error("criterion-review-actor-denied");
  }
  const candidate = input.assessment.candidates.find(
    (value) => value.id === input.candidateId,
  );
  const version = input.assessment.registryVersions.find(
    (value) => value.id === candidate?.registryVersionId,
  );
  const patientManifestDigest =
    input.assessment.patientSnapshot.metadata?.manifestDigest;
  if (!candidate || !version || !patientManifestDigest) {
    throw new Error("criterion-review-source-required");
  }
  const automatic = candidate.criterionFindings.filter(
    (finding) => finding.reviewState === "automatic-unconfirmed",
  );
  if (automatic.length === 0) {
    throw new Error("criterion-review-automatic-findings-required");
  }
  const exceptions = new Map(
    (input.exceptions ?? []).map((exception) => [
      exception.criterionId,
      exception,
    ]),
  );
  if (
    exceptions.size !== (input.exceptions ?? []).length ||
    Array.from(exceptions.keys()).some(
      (criterionId) =>
        !automatic.some((finding) => finding.criterionId === criterionId),
    )
  ) {
    throw new Error("criterion-review-exception-invalid");
  }
  const published =
    await input.db.query.trialCriterionReviewBatchPublications.findFirst({
      where: eq(trialCriterionReviewBatchPublications.id, input.idempotencyKey),
    });
  if (published) {
    if (
      published.patientId !== input.patientId ||
      published.assessmentId !== input.assessment.id ||
      published.candidateId !== input.candidateId
    ) {
      throw new Error("criterion-review-idempotency-conflict");
    }
    if (!published.reassessmentQueuedAt) {
      await input.enqueueReassessment({
        patientId: input.patientId,
        assessmentId: input.assessment.id,
        reviewBatchId: input.idempotencyKey,
      });
      await input.db
        .update(trialCriterionReviewBatchPublications)
        .set({ reassessmentQueuedAt: new Date() })
        .where(
          eq(trialCriterionReviewBatchPublications.id, input.idempotencyKey),
        );
    }
    return listPublishedCriterionReviewEvents(input.db, {
      patientId: input.patientId,
      assessmentId: input.assessment.id,
      candidateId: input.candidateId,
    });
  }
  const priorEvents = await listPublishedCriterionReviewEvents(input.db, {
    patientId: input.patientId,
    assessmentId: input.assessment.id,
    candidateId: input.candidateId,
  });
  const latestByCriterion = new Map(
    priorEvents.map((event) => [event.criterionId, event]),
  );
  const createdAt = new Date();
  const events: CriterionReviewEvent[] = automatic
    .map((finding) => {
      const exception = exceptions.get(finding.criterionId);
      const decision = exception?.decision ?? "confirm";
      const prior = latestByCriterion.get(finding.criterionId);
      if (
        decision === "correct" &&
        (!exception?.replacementState ||
          !exception.priorEventId ||
          exception.priorEventId !== prior?.id)
      ) {
        throw new Error("criterion-review-correction-lineage-required");
      }
      if (exception?.priorEventId && exception.priorEventId !== prior?.id) {
        throw new Error("criterion-review-lineage-conflict");
      }
      return {
        id: crypto.randomUUID(),
        batchId: input.idempotencyKey,
        assessmentId: input.assessment.id,
        patientId: input.patientId,
        candidateId: input.candidateId,
        criterionId: finding.criterionId,
        decision,
        originalState: finding.state,
        replacementState:
          decision === "correct" ? (exception?.replacementState ?? null) : null,
        reason: exception?.reason.trim() || input.reason.trim(),
        registryDigest: version.payloadDigest,
        patientManifestDigest,
        priorEventId: exception?.priorEventId ?? null,
        reviewerId: input.reviewerId,
        idempotencyKey: `${input.idempotencyKey}:${finding.criterionId}`,
        createdAt: createdAt.toISOString(),
      } satisfies CriterionReviewEvent;
    })
    .sort((left, right) => left.criterionId.localeCompare(right.criterionId));
  for (const event of events) {
    await input.db
      .insert(trialCriterionReviewEvents)
      .values({ ...event, createdAt: new Date(event.createdAt) })
      .onConflictDoNothing({
        target: [
          trialCriterionReviewEvents.patientId,
          trialCriterionReviewEvents.idempotencyKey,
        ],
      });
  }
  const persistedRows = await input.db
    .select()
    .from(trialCriterionReviewEvents)
    .where(eq(trialCriterionReviewEvents.batchId, input.idempotencyKey))
    .orderBy(asc(trialCriterionReviewEvents.criterionId));
  const persisted = persistedRows.map(rowToEvent);
  if (
    persisted.length !== events.length ||
    persisted.some(
      (event, index) =>
        JSON.stringify(digestValue(event)) !==
        JSON.stringify(digestValue(events[index] as CriterionReviewEvent)),
    )
  ) {
    throw new Error("criterion-review-incomplete-batch");
  }
  const eventDigest = await digestCanonicalJson(
    persisted.map(publicationDigestValue),
  );
  await input.db.insert(trialCriterionReviewBatchPublications).values({
    id: input.idempotencyKey,
    assessmentId: input.assessment.id,
    patientId: input.patientId,
    candidateId: input.candidateId,
    expectedEventCount: persisted.length,
    eventDigest,
    publishedAt: createdAt,
  });
  await input.enqueueReassessment({
    patientId: input.patientId,
    assessmentId: input.assessment.id,
    reviewBatchId: input.idempotencyKey,
  });
  await input.db
    .update(trialCriterionReviewBatchPublications)
    .set({ reassessmentQueuedAt: new Date() })
    .where(eq(trialCriterionReviewBatchPublications.id, input.idempotencyKey));
  return persisted;
}

export function reviewedFindingState(event: CriterionReviewEvent): {
  state: FindingState;
  reviewState: CriterionFindingReviewState;
} {
  if (event.decision === "reject") {
    return { state: event.originalState, reviewState: "clinician-rejected" };
  }
  return {
    state: event.replacementState ?? event.originalState,
    reviewState: "clinician-confirmed",
  };
}
