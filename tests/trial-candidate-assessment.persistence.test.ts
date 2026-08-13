import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  trialCandidateAssessments,
  trialCandidateReviewDispositions,
  user,
} from "~/lib/database/schema";
import {
  appendReviewDisposition,
  getTrialCandidateAssessment,
  listReviewDispositions,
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
    evidence: [],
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
    await context.db.delete(trialCandidateAssessments).run();
    await context.db.delete(user).run();
  });

  afterAll(() => context.dispose());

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
      disposition: "discuss-with-patient",
      reason: "Review the unresolved criteria together",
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
  });
});
