import { randomUUID } from "node:crypto";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  patientContextSnapshots,
  patientProfiles,
  trialCandidateAssessments,
  trialMatchingJobs,
  trialRegistrySourceAdmissions,
  user,
} from "~/lib/database/schema";
import { requestCurrentTrialCandidateAssessment } from "~/lib/services/trial-candidate-assessment-request.server";
import { getTrialCandidateAssessment } from "~/lib/trial-candidate-assessment";

import { createTestContext } from "./utils/test-env";

describe("current Trial Candidate Assessment request", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  beforeEach(async () => {
    await context.db.delete(trialCandidateAssessments).run();
    await context.db.delete(trialMatchingJobs).run();
    await context.db.delete(trialRegistrySourceAdmissions).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(patientProfiles).run();
    await context.db.delete(user).run();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-22T02:00:00.000Z"));
    Object.assign(context.env, {
      TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE: "active",
      TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED: "true",
      TRIAL_CANDIDATE_ASSESSMENT_OWNER_ACTIVATION_APPROVED: "true",
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  async function seedPatient() {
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
    await context.db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Non-small cell lung cancer",
      createdAt: now,
      updatedAt: now,
    });
    return patientId;
  }

  async function seedSourceAdmission() {
    const now = new Date();
    await context.db.insert(trialRegistrySourceAdmissions).values({
      id: "admission-ctgov-current",
      source: "ClinicalTrials.gov",
      permittedUse: "trial-discovery",
      approvedBy: "clinical-governance-board",
      approvedAt: new Date("2026-08-01T00:00:00.000Z"),
      legalEvidenceId: "legal-admission-ctgov-current",
      evidenceDigest: `sha256:${"a".repeat(64)}`,
      refreshExpectationHours: 24,
      accountableOwner: "trial-discovery-operations",
      enabled: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  function stubClinicalTrialsGov() {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          studies: [
            {
              protocolSection: {
                identificationModule: {
                  nctId: "NCT00000001",
                  briefTitle: "Current-format trial candidate",
                },
                statusModule: {
                  lastUpdatePostDateStruct: { date: "2026-08-20" },
                },
                designModule: { phases: ["PHASE2"] },
                conditionsModule: {
                  conditions: ["Non-small cell lung cancer"],
                },
                eligibilityModule: {
                  eligibilityCriteria:
                    "Inclusion Criteria:\n- Confirmed non-small cell lung cancer",
                },
              },
            },
          ],
        }),
      ),
    );
  }

  it("persists a canonical assessment instead of starting a legacy matching job for an authorized clinician", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    stubClinicalTrialsGov();

    const result = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });

    expect(result.assessment.lifecycle).toBe("current");
    expect(result.assessment.patientId).toBe(patientId);
    expect(result.assessment.candidates).toHaveLength(1);
    expect(result.assessment.candidates[0]?.sourceRecordId).toBe("NCT00000001");
    expect(
      await context.db.query.trialCandidateAssessments.findMany(),
    ).toHaveLength(1);
    expect(await context.db.query.trialMatchingJobs.findMany()).toHaveLength(0);
  });

  it("persists a repeated current request as an immutable reassessment", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    stubClinicalTrialsGov();

    const first = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });
    vi.setSystemTime(new Date("2026-08-22T02:01:00.000Z"));
    const second = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });

    expect(second.assessment.supersedesAssessmentId).toBe(first.assessment.id);
    await expect(
      getTrialCandidateAssessment(context.db, {
        assessmentId: first.assessment.id,
        patientId,
        enabled: true,
      }),
    ).resolves.toMatchObject({ lifecycle: "superseded" });
  });

  it("denies current assessment generation to a support caregiver", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();

    await expect(
      requestCurrentTrialCandidateAssessment(context.db, {
        patientId,
        actorRole: "caregiver_support",
      }),
    ).rejects.toThrow("current-trial-assessment-generation-denied");
  });

  it("denies active generation when owner activation is not approved", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    Object.assign(context.env, {
      TRIAL_CANDIDATE_ASSESSMENT_OWNER_ACTIVATION_APPROVED: "false",
    });

    await expect(
      requestCurrentTrialCandidateAssessment(context.db, {
        patientId,
        actorRole: "caregiver_oncologist",
      }),
    ).rejects.toThrow("current-trial-assessment-generation-denied");
  });

  it("fails closed before registry access when source admission is missing", async () => {
    const patientId = await seedPatient();
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);

    await expect(
      requestCurrentTrialCandidateAssessment(context.db, {
        patientId,
        actorRole: "caregiver_oncologist",
      }),
    ).rejects.toThrow("current-trial-assessment-source-admission-required");
    expect(fetcher).not.toHaveBeenCalled();
    expect(
      await context.db.query.trialCandidateAssessments.findMany(),
    ).toHaveLength(0);
    expect(
      await context.db.query.patientContextSnapshots.findMany(),
    ).toHaveLength(0);
  });
});
