import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  trialCandidateAssessments,
  trialCandidateReviewDispositions,
  trialCandidateShadowRuns,
  trialRegistrySourceAdmissions,
  user,
} from "~/lib/database/schema";
import {
  buildReleaseAuthorizationEvidenceDigest,
  validatePersistedReleaseAuthorization,
} from "~/lib/services/trial-candidate-assessment-access.server";
import {
  createAndSaveActiveTrialCandidateAssessment,
  createAndSaveShadowTrialCandidateAssessment,
  listShadowTrialCandidateOperations,
  recordShadowConsumptionAttempt,
} from "~/lib/services/trial-candidate-assessment-generation.server";
import {
  appendReviewDisposition,
  getTrialCandidateAssessment,
  listReviewDispositions,
  saveReassessmentVersion,
  saveTrialCandidateAssessment,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";

import { createTestContext } from "./utils/test-env";

const assessment = (patientId: string): TrialCandidateAssessment => ({
  id: "assessment-persisted",
  patientId,
  snapshotId: "snapshot-persisted",
  createdAt: "2026-08-13T12:00:00.000Z",
  contractVersion: "trial-candidate-assessment/1",
  lifecycle: "current",
  policyVersions: {
    conflict: "conflict/1",
    ranking: "ranking/1",
    portfolio: "portfolio/1",
    terminology: "ncit/2026-08",
  },
  patientSnapshot: {
    id: "snapshot-persisted",
    patientId,
    createdAt: "2026-08-13T11:00:00.000Z",
    evidence: [
      {
        id: "fact-disease",
        kind: "disease",
        value: "lung cancer",
        verification: "verified",
        observedAt: "2026-08-12T00:00:00.000Z",
        precision: "exact",
        provenance: "clinician:chart",
        contradiction: "none",
        permittedUse: "trial-screening",
      },
    ],
  },
  registryVersions: [],
  registryVersionIds: [],
  coverage: [],
  candidates: [],
  portfolio: [],
  sourceWarnings: [],
  generatedBy: "deterministic",
});

describe("versioned Trial Candidate Assessment persistence", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    await context.db.delete(trialCandidateReviewDispositions).run();
    await context.db.delete(trialCandidateShadowRuns).run();
    await context.db.delete(trialCandidateAssessments).run();
    await context.db.delete(trialRegistrySourceAdmissions).run();
    await context.db.delete(user).run();
  });

  afterAll(() => context.dispose());

  it("binds activation to current evidence and all required approval roles", async () => {
    const approvedAt = new Date("2026-08-13T10:00:00.000Z");
    const expiresAt = new Date("2026-08-14T10:00:00.000Z");
    const evidenceVersion =
      "benchmark/1|conformance/1|trial-candidate-assessment/1|policy/1";
    const approvals = ["clinical", "governance", "legal", "operations"].map(
      (kind) => ({
        kind: kind as "clinical" | "governance" | "legal" | "operations",
        actorId: `${kind}-approver`,
        approvedAt: approvedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        evidenceVersion,
      }),
    );
    const artifact = {
      id: "release-1",
      targetState: "active" as const,
      allowed: true,
      reasonsJson: "[]",
      evidenceDigest: "",
      benchmarkVersion: "benchmark/1",
      conformanceVersion: "conformance/1",
      contractVersion: "trial-candidate-assessment/1",
      policyBundleVersion: "policy/1",
      sourceHealth: "healthy" as const,
      approvedByJson: JSON.stringify(approvals),
      approvedAt,
      expiresAt,
      rollbackReady: true,
      monitoringReady: true,
      createdAt: approvedAt,
    };
    artifact.evidenceDigest = await buildReleaseAuthorizationEvidenceDigest({
      targetState: artifact.targetState,
      allowed: artifact.allowed,
      reasons: [],
      benchmarkVersion: artifact.benchmarkVersion,
      conformanceVersion: artifact.conformanceVersion,
      contractVersion: artifact.contractVersion,
      policyBundleVersion: artifact.policyBundleVersion,
      sourceHealth: artifact.sourceHealth,
      approvals,
      approvedAt: approvedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      rollbackReady: true,
      monitoringReady: true,
    });

    const expected = {
      targetState: "active" as const,
      benchmarkVersion: "benchmark/1",
      conformanceVersion: "conformance/1",
      policyBundleVersion: "policy/1",
      now: new Date("2026-08-13T12:00:00.000Z"),
    };
    await expect(
      validatePersistedReleaseAuthorization(artifact, expected),
    ).resolves.toEqual({ allowed: true, reasons: [] });
    await expect(
      validatePersistedReleaseAuthorization(
        { ...artifact, benchmarkVersion: "benchmark/unreviewed" },
        expected,
      ),
    ).resolves.toBeUndefined();
  });

  it("round trips an immutable assessment through the typed boundary", async () => {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Assessment Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });

    await saveTrialCandidateAssessment(context.db, assessment(patientId));
    const stored = await getTrialCandidateAssessment(context.db, {
      assessmentId: "assessment-persisted",
      patientId,
      enabled: true,
    });

    expect(stored).toEqual(assessment(patientId));
    await expect(
      getTrialCandidateAssessment(context.db, {
        assessmentId: "assessment-persisted",
        patientId,
        enabled: false,
      }),
    ).resolves.toBeNull();
  });

  it("creates and persists a governed shadow assessment through the production orchestration seam", async () => {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Assessment Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(trialRegistrySourceAdmissions).values({
      id: "admission-ctgov-1",
      source: "ClinicalTrials.gov",
      permittedUse: "trial-discovery",
      approvedBy: "clinical-governance-board",
      approvedAt: new Date("2026-08-01T00:00:00.000Z"),
      legalEvidenceId: "legal-admission-ctgov-1",
      evidenceDigest: `sha256:${"b".repeat(64)}`,
      refreshExpectationHours: 24,
      accountableOwner: "trial-discovery-operations",
      enabled: true,
      createdAt: now,
      updatedAt: now,
    });

    const result = await createAndSaveShadowTrialCandidateAssessment(
      context.db,
      {
        assessmentId: "assessment-generated-shadow",
        releasedAssessmentId: "assessment-currently-released",
        createdAt: "2026-08-13T12:00:00.000Z",
        contractVersion: "trial-candidate-assessment/1",
        policyVersions: assessment(patientId).policyVersions,
        snapshot: assessment(patientId).patientSnapshot,
        sources: [
          {
            source: "ClinicalTrials.gov",
            admissionId: "admission-ctgov-1",
            discoveryPlan: {
              diseaseTerms: ["non-small cell lung cancer"],
              subtypeTerms: [],
              maxPagesPerLane: 3,
            },
          },
        ],
      },
      {
        fetcher: async () =>
          new Response(JSON.stringify({ studies: [] }), { status: 200 }),
      },
    );

    expect(result.influenceAllowed).toBe(false);
    expect(result.releasedAssessmentId).toBe("assessment-currently-released");
    expect(result.telemetry.candidateCount).toBe(0);
    expect(result.telemetry.status).toBe("warning");
    expect(
      await context.db.query.trialCandidateShadowRuns.findMany(),
    ).toHaveLength(1);
    const operations = await listShadowTrialCandidateOperations(context.db);
    expect(operations[0]).toMatchObject({
      assessmentId: "assessment-generated-shadow",
      candidateCount: 0,
      evaluationGap: true,
      status: "warning",
    });
    expect(JSON.stringify(operations)).not.toContain(patientId);
    await expect(
      getTrialCandidateAssessment(context.db, {
        assessmentId: result.assessment.id,
        patientId,
        enabled: true,
      }),
    ).resolves.toBeNull();

    await expect(
      recordShadowConsumptionAttempt(context.db, "assessment-generated-shadow"),
    ).resolves.toBe(true);
    expect(
      await context.db.query.trialCandidateShadowRuns.findFirst(),
    ).toMatchObject({
      attemptedConsumptionCount: 1,
      incidentCount: 1,
      status: "shutdown",
    });

    // Failure before telemetry is written must not expose the package.
    await context.db.delete(trialCandidateShadowRuns).run();
    await expect(
      getTrialCandidateAssessment(context.db, {
        assessmentId: result.assessment.id,
        patientId,
        enabled: true,
      }),
    ).resolves.toBeNull();
    const active = await createAndSaveActiveTrialCandidateAssessment(
      context.db,
      {
        assessmentId: "assessment-generated-active",
        releasedAssessmentId: "",
        createdAt: "2026-08-13T13:00:00.000Z",
        contractVersion: "trial-candidate-assessment/1",
        policyVersions: assessment(patientId).policyVersions,
        snapshot: assessment(patientId).patientSnapshot,
        sources: [
          {
            source: "ClinicalTrials.gov",
            admissionId: "admission-ctgov-1",
            discoveryPlan: {
              diseaseTerms: ["non-small cell lung cancer"],
              subtypeTerms: [],
              maxPagesPerLane: 3,
            },
          },
        ],
      },
      {
        fetcher: async () =>
          new Response(JSON.stringify({ studies: [] }), { status: 200 }),
      },
    );

    expect(active.influenceAllowed).toBe(true);
    expect(active.releasedAssessmentId).toBe("assessment-generated-active");
    expect(
      (await context.db.query.trialCandidateShadowRuns.findMany()).some(
        (run) => run.assessmentId === active.assessment.id,
      ),
    ).toBe(false);
    await expect(
      getTrialCandidateAssessment(context.db, {
        assessmentId: active.assessment.id,
        patientId,
        enabled: true,
      }),
    ).resolves.toEqual(active.assessment);
  });

  it("appends clinician dispositions without mutating the assessment", async () => {
    const patientId = randomUUID();
    const clinicianId = randomUUID();
    const now = new Date();
    for (const [id, role] of [
      [patientId, "patient"],
      [clinicianId, "admin"],
    ] as const) {
      await context.db.insert(user).values({
        id,
        email: `${id}@example.com`,
        name: role,
        emailVerified: true,
        role,
        banned: false,
        createdAt: now,
        updatedAt: now,
      });
    }
    await saveTrialCandidateAssessment(context.db, assessment(patientId));

    const event = await appendReviewDisposition(context.db, {
      id: "disposition-1",
      idempotencyKey: "review-1",
      assessmentId: "assessment-persisted",
      patientId,
      actorId: clinicianId,
      actorRole: "clinician",
      candidateId: null,
      eventType: "disposition",
      disposition: "discuss-with-patient",
      reason: "Review the unresolved criteria together",
      correction: null,
      priorEventId: null,
      createdAt: "2026-08-13T13:00:00.000Z",
    });
    const replay = await appendReviewDisposition(context.db, {
      ...event,
      id: "disposition-retry",
    });

    expect(replay.id).toBe("disposition-1");
    expect(
      await listReviewDispositions(
        context.db,
        patientId,
        "assessment-persisted",
      ),
    ).toEqual([event]);
    expect(
      await getTrialCandidateAssessment(context.db, {
        assessmentId: "assessment-persisted",
        patientId,
        enabled: true,
      }),
    ).toEqual(assessment(patientId));

    const correction = await appendReviewDisposition(context.db, {
      ...event,
      id: "correction-1",
      idempotencyKey: "correction-1",
      eventType: "evidence-correction",
      disposition: "correction-proposed",
      correction: {
        evidenceId: "fact-disease",
        proposedValue: "Corrected disease value",
        proposedVerification: "verified",
      },
      priorEventId: event.id,
      createdAt: "2026-08-13T14:00:00.000Z",
    });
    expect(correction.eventType).toBe("evidence-correction");
    await expect(
      appendReviewDisposition(context.db, {
        ...correction,
        id: "correction-invalid-evidence",
        idempotencyKey: "correction-invalid-evidence",
        correction: {
          evidenceId: "not-in-assessment",
          proposedValue: "Corrected disease value",
          proposedVerification: "verified",
        },
        priorEventId: null,
      }),
    ).rejects.toThrow("review-disposition-evidence-invalid");
    await expect(
      appendReviewDisposition(context.db, {
        ...correction,
        id: "correction-competing",
        idempotencyKey: "correction-competing",
      }),
    ).rejects.toThrow("review-disposition-concurrency-conflict");
  });

  it("persists reassessment lineage without rewriting prior results", async () => {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Assessment Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    const previous = assessment(patientId);
    await saveTrialCandidateAssessment(context.db, previous);
    const next = {
      ...previous,
      id: "assessment-reassessed",
      supersedesAssessmentId: previous.id,
      createdAt: "2026-08-14T12:00:00.000Z",
    };

    await saveReassessmentVersion(context.db, {
      previousAssessmentId: previous.id,
      assessment: next,
    });

    await expect(
      getTrialCandidateAssessment(context.db, {
        assessmentId: previous.id,
        patientId,
        enabled: true,
      }),
    ).resolves.toEqual({ ...previous, lifecycle: "superseded" });
    await expect(
      getTrialCandidateAssessment(context.db, {
        assessmentId: next.id,
        patientId,
        enabled: true,
      }),
    ).resolves.toEqual(next);
  });
});
