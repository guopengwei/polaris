import { randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  patientCaregivers,
  trialCandidateAssessments,
  trialCriterionReviewBatchPublications,
  trialCriterionReviewEvents,
  user,
} from "~/lib/database/schema";
import {
  listPublishedCriterionReviewEvents,
  publishCriterionReviewBatch,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import { createTestContext } from "./utils/test-env";

describe("criterion review batch publication", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let patientId: string;
  let reviewerId: string;
  let assessment: TrialCandidateAssessment;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    context.env.CAREGIVER_MANAGE_CAPABILITIES_V1 = "true";
  });

  beforeEach(async () => {
    await context.db.delete(trialCriterionReviewBatchPublications).run();
    await context.db.delete(trialCriterionReviewEvents).run();
    await context.db.delete(trialCandidateAssessments).run();
    await context.db.delete(patientCaregivers).run();
    await context.db.delete(user).run();
    patientId = randomUUID();
    reviewerId = randomUUID();
    const now = new Date("2026-08-23T00:00:00.000Z");
    await context.db.insert(user).values([
      {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Review Patient",
        emailVerified: true,
        role: "patient",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: reviewerId,
        email: `${reviewerId}@example.com`,
        name: "Review Clinician",
        emailVerified: true,
        role: "caregiver_oncologist",
        isProfessional: true,
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(patientCaregivers).values({
      id: randomUUID(),
      patientId,
      caregiverId: reviewerId,
      role: "manage",
      status: "accepted",
      invitedAt: now,
      invitedBy: patientId,
      acceptedAt: now,
      manageConfirmedAt: now,
      manageConfirmedBy: patientId,
      createdAt: now,
      updatedAt: now,
    });
    assessment = {
      id: randomUUID(),
      patientId,
      snapshotId: "snapshot-review-v4",
      createdAt: now.toISOString(),
      contractVersion: "trial-candidate-assessment/4",
      lifecycle: "current",
      policyVersions: {
        conflict: "conflict/1",
        ranking: "ranking/3",
        portfolio: "portfolio/1",
        terminology: "terminology/1",
        discovery: "discovery-fit/2",
        patientEvidence: "patient-evidence-manifest/3",
        studyScope: "oncology-study-scope/1",
        eligibilityParser: "eligibility-parser/2",
        eligibilityAssessment: "eligibility-assessment/1",
      },
      patientSnapshot: {
        id: "snapshot-review-v4",
        patientId,
        createdAt: now.toISOString(),
        evidence: [],
        metadata: {
          schemaVersion: 4,
          manifestPolicyVersion: "patient-evidence-manifest/3",
          manifestDigest: `sha256:${"a".repeat(64)}`,
          sources: [],
        },
      },
      registryVersions: [
        {
          id: "registry-review-v4",
          source: "ClinicalTrials.gov",
          sourceRecordId: "NCT00000001",
          payloadDigest: `sha256:${"b".repeat(64)}`,
          retrievedAt: now.toISOString(),
          freshness: "current",
          rawDiseaseTerms: [],
          diseaseAnnotations: [],
          phases: [],
          interventions: [],
          sites: [],
          criteria: [
            {
              id: "criterion-review-v4",
              kind: "inclusion",
              text: "Exact registry criterion",
              logic: "all",
            },
          ],
        },
      ],
      registryVersionIds: ["registry-review-v4"],
      coverage: [],
      candidates: [
        {
          id: "candidate-review-v4",
          clusterId: "cluster-review-v4",
          registryVersionId: "registry-review-v4",
          source: "ClinicalTrials.gov",
          sourceRecordId: "NCT00000001",
          title: "Review study",
          reviewTier: "possible-with-questions",
          tierReasons: [],
          orderingFactors: [],
          criterionFindings: [
            {
              criterionId: "criterion-review-v4",
              criterionText: "Exact registry criterion",
              criterionKind: "inclusion",
              state: "met",
              patientEvidenceRefs: [],
              registryEvidenceRef: "registry-review-v4#criterion-review-v4",
              missingEvidence: [],
              method: "model-assisted",
              methodVersion: "model-v4",
              promptVersion: "prompt-v4",
              rationale: "Automatic rationale",
              reviewState: "automatic-unconfirmed",
            },
          ],
          verifiedConflicts: [],
          interventions: [],
          phases: [],
          sites: [],
          freshness: "current",
          featured: true,
          accountingState: "featured",
          accountingReason: "review",
        },
      ],
      portfolio: [],
      sourceWarnings: [],
      generatedBy: "mixed",
    };
    assessment.portfolio = assessment.candidates;
    await context.db.insert(trialCandidateAssessments).values({
      id: assessment.id,
      patientId,
      snapshotId: assessment.snapshotId,
      contractVersion: assessment.contractVersion,
      lifecycle: "current",
      payload: "{}",
      payloadDigest: "test-only",
      storageFormat: "inline-json/1",
      createdAt: now,
    });
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("publishes all criterion events last, retries idempotently, and preserves correction lineage", async () => {
    const enqueue = vi.fn(async () => {});
    const batchId = randomUUID();
    const confirmed = await publishCriterionReviewBatch({
      db: context.db,
      assessment,
      patientId,
      candidateId: "candidate-review-v4",
      reviewerId,
      idempotencyKey: batchId,
      reason: "Reviewed against the chart",
      enqueueReassessment: enqueue,
    });
    expect(confirmed).toHaveLength(1);
    expect(enqueue).toHaveBeenCalledTimes(1);
    await expect(
      publishCriterionReviewBatch({
        db: context.db,
        assessment,
        patientId,
        candidateId: "candidate-review-v4",
        reviewerId,
        idempotencyKey: batchId,
        reason: "Reviewed against the chart",
        enqueueReassessment: enqueue,
      }),
    ).resolves.toHaveLength(1);
    expect(enqueue).toHaveBeenCalledTimes(1);

    const correctionBatchId = randomUUID();
    const corrected = await publishCriterionReviewBatch({
      db: context.db,
      assessment,
      patientId,
      candidateId: "candidate-review-v4",
      reviewerId,
      idempotencyKey: correctionBatchId,
      reason: "Bulk review",
      exceptions: [
        {
          criterionId: "criterion-review-v4",
          decision: "correct",
          replacementState: "unknown",
          reason: "The chart does not support confirmation",
          priorEventId: confirmed[0]?.id,
        },
      ],
      enqueueReassessment: enqueue,
    });
    const replay = {
      db: context.db,
      assessment,
      patientId,
      candidateId: "candidate-review-v4",
      reviewerId,
      idempotencyKey: batchId,
      reason: "Reviewed against the chart",
      enqueueReassessment: enqueue,
    };
    await expect(publishCriterionReviewBatch(replay)).resolves.toEqual(
      confirmed,
    );
    await expect(
      publishCriterionReviewBatch({ ...replay, reason: "Different review" }),
    ).rejects.toThrow("criterion-review-idempotency-conflict");
    await expect(
      publishCriterionReviewBatch({ ...replay, reviewerId: patientId }),
    ).rejects.toThrow("criterion-review-idempotency-conflict");
    expect(enqueue).toHaveBeenCalledTimes(2);
    expect(corrected.at(-1)).toMatchObject({
      decision: "correct",
      replacementState: "unknown",
      priorEventId: confirmed[0]?.id,
    });
  });

  it("lets patients correct one automatic finding without confirming siblings or inventing prior review IDs", async () => {
    const first = assessment.candidates[0]?.criterionFindings[0];
    if (!first) throw new Error("fixture_finding_required");
    assessment.candidates[0]?.criterionFindings.push({
      ...first,
      criterionId: "untouched",
    });
    const events = await publishCriterionReviewBatch({
      db: context.db,
      assessment,
      patientId,
      candidateId: "candidate-review-v4",
      reviewerId: patientId,
      idempotencyKey: randomUUID(),
      reason: "Known care history",
      criterionIds: [first.criterionId],
      exceptions: [
        {
          criterionId: first.criterionId,
          decision: "correct",
          replacementState: "unknown",
          reason: "The record is ambiguous",
        },
      ],
      enqueueReassessment: async () => {},
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      decision: "correct",
      priorEventId: null,
      reviewerAuthority: "patient-confirmed",
    });
    await expect(
      publishCriterionReviewBatch({
        db: context.db,
        assessment,
        patientId,
        candidateId: "candidate-review-v4",
        reviewerId: patientId,
        idempotencyKey: randomUUID(),
        reason: "Stale correction",
        criterionIds: [first.criterionId],
        exceptions: [
          {
            criterionId: first.criterionId,
            decision: "correct",
            replacementState: "met",
            reason: "Stale",
          },
        ],
        enqueueReassessment: async () => {},
      }),
    ).rejects.toThrow("criterion-review-correction-lineage-required");
  });

  it("does not expose incomplete event batches", async () => {
    await context.db.insert(trialCriterionReviewEvents).values({
      id: randomUUID(),
      batchId: "incomplete-batch",
      assessmentId: assessment.id,
      patientId,
      candidateId: "candidate-review-v4",
      criterionId: "criterion-review-v4",
      decision: "confirm",
      originalState: "met",
      reason: "incomplete",
      registryDigest: `sha256:${"b".repeat(64)}`,
      patientManifestDigest: `sha256:${"a".repeat(64)}`,
      reviewerId,
      idempotencyKey: randomUUID(),
      createdAt: new Date(),
    });
    await expect(
      listPublishedCriterionReviewEvents(context.db, {
        patientId,
        assessmentId: assessment.id,
      }),
    ).resolves.toEqual([]);
  });
});
