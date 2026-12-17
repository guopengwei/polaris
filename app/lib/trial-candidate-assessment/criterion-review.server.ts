import { and, asc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import {
  trialCriterionReviewBatchPublications,
  trialCriterionReviewEvents,
} from "~/lib/database/schema";
import { reviewerAuthority } from "~/lib/services/patient-action-commands.server";
import { resolvePatientWorkspaceAccessForActor } from "~/lib/services/patient-workspace-access.server";
import { digestCanonicalJson, stableJson } from "./canonical-json";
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
  reviewerAuthority?: string | null;
  idempotencyKey: string;
  createdAt: string;
}

function rowToEvent(
  row: typeof trialCriterionReviewEvents.$inferSelect,
): CriterionReviewEvent {
  const { reviewerAuthority: authority, ...legacy } = row;
  return {
    ...legacy,
    ...(authority ? { reviewerAuthority: authority } : {}),
    createdAt: row.createdAt.toISOString(),
  };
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
  criterionIds?: string[];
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
  const access = await resolvePatientWorkspaceAccessForActor(
    input.reviewerId,
    input.patientId,
  );
  if (!access.capabilities["review.resolve"])
    throw new Error("criterion-review-actor-denied");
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
  const requested = input.criterionIds ? new Set(input.criterionIds) : null;
  const automatic = candidate.criterionFindings.filter(
    (finding) =>
      finding.reviewState === "automatic-unconfirmed" &&
      (!requested || requested.has(finding.criterionId)),
  );
  if (
    requested &&
    (!requested.size ||
      requested.size !== input.criterionIds?.length ||
      automatic.length !== requested.size)
  )
    throw new Error("criterion-review-exception-invalid");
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
        !published &&
        decision === "correct" &&
        (!exception?.replacementState || exception.priorEventId !== prior?.id)
      ) {
        throw new Error("criterion-review-correction-lineage-required");
      }
      if (
        !published &&
        exception?.priorEventId &&
        exception.priorEventId !== prior?.id
      ) {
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
        reviewerAuthority: reviewerAuthority(access),
        idempotencyKey: `${input.idempotencyKey}:${finding.criterionId}`,
        createdAt: createdAt.toISOString(),
      } satisfies CriterionReviewEvent;
    })
    .sort((left, right) => left.criterionId.localeCompare(right.criterionId));
  if (published) {
    if (
      published.patientId !== input.patientId ||
      published.assessmentId !== input.assessment.id ||
      published.candidateId !== input.candidateId
    ) {
      throw new Error("criterion-review-idempotency-conflict");
    }
    const batch = priorEvents.filter(
      (event) => event.batchId === input.idempotencyKey,
    );
    // Historical digests include random IDs and timestamps. Validate that
    // digest on read, then compare only the caller-controlled event identity.
    if (
      batch.length !== events.length ||
      (await digestCanonicalJson(batch.map(digestValue))) !==
        (await digestCanonicalJson(events.map(digestValue)))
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
    return batch;
  }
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
        stableJson(digestValue(event)) !==
        stableJson(digestValue(events[index] as CriterionReviewEvent)),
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
  const authority = event.reviewerAuthority ?? "clinician-verified";
  const reviewer =
    authority === "patient-confirmed"
      ? "patient"
      : authority === "caregiver-confirmed"
        ? "caregiver"
        : authority === "administrator-confirmed"
          ? "administrator"
          : "clinician";
  if (event.decision === "reject") {
    return { state: event.originalState, reviewState: `${reviewer}-rejected` };
  }
  return {
    state: event.replacementState ?? event.originalState,
    reviewState: `${reviewer}-confirmed`,
  };
}
