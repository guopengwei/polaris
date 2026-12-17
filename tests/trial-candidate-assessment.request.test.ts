import { randomUUID } from "node:crypto";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { recoverTrialAssessmentCompletion } from "@workers/shared/trial-assessment-publication";
import { consumeCurrentTrialCandidateAssessment } from "@workers/trial-matcher/current-assessment-consumer";
import { eq } from "drizzle-orm";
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
  llmJobs,
  patientContextSnapshots,
  patientProfiles,
  trialCandidateAssessments,
  trialMatchingJobs,
  trialRegistrySourceAdmissions,
  user,
} from "~/lib/database/schema";
import { loadTrialCandidateAssessmentPresentation } from "~/lib/services/trial-candidate-assessment-read.server";
import { requestCurrentTrialCandidateAssessment } from "~/lib/services/trial-candidate-assessment-request.server";
import {
  createTrialCandidateAssessmentStore,
  getTrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";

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
      ENVIRONMENT: "development",
      TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING: "false",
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

  async function seedPatient(primaryDiagnosis = "Non-small cell lung cancer") {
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
      primaryDiagnosis,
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

  it.each([0, 1, 2, 3, 4, 5])(
    "budgets V1 after checking overall status, sites and assessable criteria (rotation %i)",
    async (rotation) => {
      const patientId = await seedPatient();
      await seedSourceAdmission();
      const studies = Array.from({ length: 6 }, (_, i) => ({
        protocolSection: {
          identificationModule: {
            nctId: `NCT0000000${i + 1}`,
            briefTitle: "Synthetic",
          },
          statusModule: { overallStatus: i < 3 ? "COMPLETED" : "RECRUITING" },
          contactsLocationsModule: {
            locations: [
              { status: i === 3 ? "ACTIVE_NOT_RECRUITING" : "RECRUITING" },
            ],
          },
          eligibilityModule:
            i === 4
              ? {}
              : {
                  eligibilityCriteria:
                    "Inclusion Criteria:\n- Confirmed non-small cell lung cancer",
                },
        },
      }));
      vi.stubGlobal(
        "fetch",
        vi.fn(async () =>
          Response.json({
            studies: [
              ...studies.slice(rotation),
              ...studies.slice(0, rotation),
            ],
          }),
        ),
      );
      const { assessment } = await requestCurrentTrialCandidateAssessment(
        context.db,
        {
          patientId,
          actorRole: "caregiver_oncologist",
          assessmentLimit: 5,
        },
      );
      expect(assessment.discoveryCoverage).toMatchObject({
        discovered: 6,
        scopeExcluded: 5,
        assessed: 1,
        deferred: 0,
      });
      expect(assessment.coverage[0]?.retainedRecords).toBe(6);
      expect(assessment.candidates).toMatchObject([
        { sourceRecordId: "NCT00000006", featured: true },
      ]);
    },
  );

  it("preserves the last good assessment when every registry lane fails", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    stubClinicalTrialsGov();
    const request = { patientId, actorRole: "caregiver_oncologist" };
    const previous = await requestCurrentTrialCandidateAssessment(
      context.db,
      request,
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 503 })),
    );
    await expect(
      requestCurrentTrialCandidateAssessment(context.db, request),
    ).rejects.toThrow("trial-registry-unavailable");
    const rows = await context.db.query.trialCandidateAssessments.findMany();
    expect(rows.map((row) => row.id)).toEqual([previous.assessment.id]);
  });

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

  it.each([1, 3])(
    "completes redelivery at attempt %i from its immutable publication without another registry request",
    async (attempt) => {
      const patientId = await seedPatient();
      await seedSourceAdmission();
      stubClinicalTrialsGov();
      const { assessment } = await requestCurrentTrialCandidateAssessment(
        context.db,
        {
          patientId,
          actorRole: "caregiver_oncologist",
        },
      );
      const now = new Date(assessment.createdAt);
      const [job] = await context.db
        .insert(llmJobs)
        .values({
          id: assessment.id,
          patientId,
          worker: "trial-matcher",
          jobType: "trial-candidate-assessment",
          // Prior publication committed without a terminal intent. Neither an
          // executable delivery nor an exhausted attempt needs the registry.
          attempt,
          maxAttempts: 3,
          dispatchGeneration: 2,
          status: "queued",
          payload: JSON.stringify({
            patientId,
            expectedSnapshotId: assessment.snapshotId,
            admissionId: "admission-ctgov-current",
            admissionEvidenceDigest: `sha256:${"a".repeat(64)}`,
            runtime: { environment: "development" },
          }),
          availableAt: now,
          queuedAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      if (!job) throw new Error("fixture trial job missing");
      await expect(
        recoverTrialAssessmentCompletion(context.db, {
          ...job,
          payload: JSON.stringify({
            patientId,
            expectedSnapshotId: "other-snapshot",
            runtime: { environment: "development" },
          }),
        }),
      ).resolves.toBeUndefined();
      const fetchRegistry = vi
        .fn()
        .mockRejectedValue(new Error("fixture registry unavailable"));
      vi.stubGlobal("fetch", fetchRegistry);
      const ack = vi.fn();
      const retry = vi.fn();
      const canonicalMessage = createLlmJobQueueMessage({
        jobId: assessment.id,
        worker: "trial-matcher",
        jobType: "trial-candidate-assessment",
        phase: "default",
        attempt,
        dispatchGeneration: 2,
      });
      await consumeCurrentTrialCandidateAssessment({
        db: context.db,
        env: context.env,
        canonicalMessage,
        message: {
          id: randomUUID(),
          body: canonicalMessage,
          attempts: 4,
          timestamp: now,
          ack,
          retry,
        } as Message<unknown>,
        metrics: { record: vi.fn() },
        requestId: "synthetic-receipt-redelivery",
      });
      expect(fetchRegistry).not.toHaveBeenCalled();
      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();
      expect(
        await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, assessment.id),
        }),
      ).toMatchObject({ status: "completed", resultRef: assessment.id });
      expect(
        await context.db.query.trialCandidateAssessments.findMany(),
      ).toMatchObject([{ id: assessment.id, supersedesAssessmentId: null }]);
    },
  );

  it("does not publish a current marker after the exact execution has settled as failed", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    stubClinicalTrialsGov();
    const { assessment } = await requestCurrentTrialCandidateAssessment(
      context.db,
      { patientId, actorRole: "caregiver_oncologist" },
    );
    const marker = await context.db.query.trialCandidateAssessments.findFirst({
      where: eq(trialCandidateAssessments.id, assessment.id),
    });
    if (!marker) throw new Error("missing synthetic marker");
    const id = randomUUID();
    const now = new Date(assessment.createdAt);
    await context.db.insert(llmJobs).values({
      id,
      patientId,
      worker: "trial-matcher",
      jobType: "trial-candidate-assessment",
      status: "failed",
      terminalOutcome: JSON.stringify({ status: "failed" }),
      payload: JSON.stringify({
        patientId,
        expectedSnapshotId: marker.snapshotId,
      }),
      availableAt: now,
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await expect(
      context.db
        .insert(trialCandidateAssessments)
        .values({ ...marker, id })
        .run(),
    ).rejects.toThrow();
    expect(
      await context.db.query.trialCandidateAssessments.findFirst({
        where: eq(trialCandidateAssessments.id, id),
      }),
    ).toBeUndefined();
  });

  it("discovers Trial Candidates through bilingual aliases before the complete label", async () => {
    const condition =
      "胆管恶性肿瘤 (Bile duct malignant neoplasm / Cholangiocarcinoma)";
    const patientId = await seedPatient(condition);
    await seedSourceAdmission();
    const queries: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (request: RequestInfo | URL) => {
        const query = new URL(String(request)).searchParams.get("query.cond");
        if (query) queries.push(query);
        return Response.json({
          studies:
            query === "Bile duct malignant neoplasm" ||
            query === "Cholangiocarcinoma"
              ? [
                  {
                    protocolSection: {
                      identificationModule: {
                        nctId: "NCT00000002",
                        briefTitle: "Alias-discovered trial candidate",
                      },
                      statusModule: {
                        lastUpdatePostDateStruct: { date: "2026-08-20" },
                      },
                      conditionsModule: {
                        conditions: ["Cholangiocarcinoma"],
                      },
                    },
                  },
                ]
              : [],
        });
      }),
    );

    const result = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });
    const persisted = await getTrialCandidateAssessment(context.db, {
      assessmentId: result.assessment.id,
      patientId,
      enabled: true,
    });

    expect(queries).toEqual([
      "胆管恶性肿瘤",
      "Bile duct malignant neoplasm",
      "Cholangiocarcinoma",
      condition,
    ]);
    expect(persisted?.candidates).toHaveLength(1);
    expect(persisted?.candidates[0]?.sourceRecordId).toBe("NCT00000002");
    expect(persisted?.registryVersions).toHaveLength(1);
    expect(persisted?.policyVersions.terminology).toBe(
      "source-alias-segmentation/1",
    );
    expect(persisted?.coverage[0]).toMatchObject({
      pagesFetched: 4,
      recordsSeen: 2,
      retainedRecords: 1,
      failures: [],
    });
    expect(persisted?.coverage[0]?.queries).toHaveLength(4);
    expect(
      persisted?.coverage[0]?.queries.every((query) =>
        /^sha256:[a-f0-9]{64}$/.test(query),
      ),
    ).toBe(true);
    expect(JSON.stringify(persisted?.coverage)).not.toContain(condition);
  });

  it("publishes a current empty assessment with warning telemetry when every lane is empty", async () => {
    const condition =
      "胆管恶性肿瘤 (Bile duct malignant neoplasm / Cholangiocarcinoma)";
    const patientId = await seedPatient(condition);
    await seedSourceAdmission();
    const fetcher = vi.fn(async () => Response.json({ studies: [] }));
    vi.stubGlobal("fetch", fetcher);

    const result = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });
    const persisted = await getTrialCandidateAssessment(context.db, {
      assessmentId: result.assessment.id,
      patientId,
      enabled: true,
    });

    expect(fetcher).toHaveBeenCalledTimes(4);
    expect(result.assessment.lifecycle).toBe("current");
    expect(result.assessment.candidates).toEqual([]);
    expect(result.assessment.registryVersions).toEqual([]);
    expect(result.telemetry).toMatchObject({
      candidateCount: 0,
      sourceFailureCount: 0,
      partialSourceCount: 0,
      status: "warning",
    });
    expect(persisted).toEqual(result.assessment);
    expect(await context.db.query.trialMatchingJobs.findMany()).toEqual([]);
  });

  it("preserves empty-assessment warning telemetry behind the v2 staging gate", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    Object.assign(context.env, {
      ENVIRONMENT: "staging",
      TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING: "true",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ studies: [] })),
    );

    const result = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });

    expect(result.assessment).toMatchObject({
      contractVersion: "trial-candidate-assessment/2",
      candidates: [],
      registryVersions: [],
      discoveryCoverage: {
        discovered: 0,
        scopeExcluded: 0,
        assessed: 0,
        deferred: 0,
        overrideRetained: 0,
      },
    });
    expect(result.telemetry).toMatchObject({
      candidateCount: 0,
      sourceFailureCount: 0,
      status: "warning",
    });
  });

  it("publishes a cutoff-accounted v2 successor for the staging-shaped bilingual corpus", async () => {
    const condition =
      "胆管恶性肿瘤 (Bile duct malignant neoplasm / Cholangiocarcinoma)";
    const patientId = await seedPatient(condition);
    await seedSourceAdmission();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ studies: [] })),
    );
    const original = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });
    const originalRow =
      await context.db.query.trialCandidateAssessments.findFirst({
        where: (fields, { eq }) => eq(fields.id, original.assessment.id),
      });
    const originalBytes = {
      payload: originalRow?.payload,
      payloadDigest: originalRow?.payloadDigest,
    };

    Object.assign(context.env, {
      ENVIRONMENT: "staging",
      TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING: "true",
    });
    const studies = Array.from({ length: 145 }, (_, index) => {
      const retained = index < 60;
      return {
        protocolSection: {
          identificationModule: {
            nctId: `NCT${String(index + 100).padStart(8, "0")}`,
            briefTitle: retained
              ? `Cholangiocarcinoma treatment ${index}`
              : `Unrelated completed study ${index}`,
          },
          statusModule: {
            overallStatus: retained ? "RECRUITING" : "COMPLETED",
            lastUpdatePostDateStruct: { date: "2026-08-20" },
          },
          designModule: {
            studyType: "INTERVENTIONAL",
            phases: ["PHASE2"],
            designInfo: { primaryPurpose: "TREATMENT" },
          },
          conditionsModule: {
            conditions: ["Cholangiocarcinoma"],
          },
        },
      };
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (request: RequestInfo | URL) =>
        Response.json({
          studies:
            new URL(String(request)).searchParams.get("query.cond") ===
            "Cholangiocarcinoma"
              ? studies
              : [],
        }),
      ),
    );

    const successor = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });
    const store = createTrialCandidateAssessmentStore({
      db: context.db,
      artifacts: context.env.R2,
    });
    const full = await store.loadFull({
      assessmentId: successor.assessment.id,
      patientId,
      enabled: true,
    });

    expect(successor.assessment).toMatchObject({
      contractVersion: "trial-candidate-assessment/2",
      supersedesAssessmentId: original.assessment.id,
      discoveryCoverage: {
        discovered: 145,
        scopeExcluded: 0,
        assessed: 145,
        deferred: 85,
        overrideRetained: 0,
      },
    });
    expect(successor.assessment.candidates).toHaveLength(60);
    expect(successor.assessment.registryVersions).toHaveLength(60);
    expect(successor.assessment.policyVersions.discovery).toBe(
      "discovery-fit/1",
    );
    expect(successor.assessment.coverage[0]).toMatchObject({
      recordsSeen: 145,
      retainedRecords: 145,
      failures: [],
      limits: [],
    });
    expect(full?.discoveredRegistryVersions).toHaveLength(145);
    expect(full?.discoveryDecisions).toHaveLength(145);
    const firstPage = await store.browse(
      {
        assessmentId: successor.assessment.id,
        patientId,
        enabled: true,
      },
      { filters: { phases: ["PHASE2"] }, pageSize: 10, cursor: null },
    );
    const secondPage = await store.browse(
      {
        assessmentId: successor.assessment.id,
        patientId,
        enabled: true,
      },
      {
        filters: { phases: ["PHASE2"] },
        pageSize: 10,
        cursor: firstPage?.nextCursor ?? null,
      },
    );
    expect(firstPage).toMatchObject({ total: 60 });
    expect(firstPage?.items).toHaveLength(10);
    expect(secondPage?.items).toHaveLength(10);
    expect(
      secondPage?.items.some((item) =>
        firstPage?.items.some(
          (first) => first.candidate.id === item.candidate.id,
        ),
      ),
    ).toBe(false);
    await expect(
      store.browse(
        {
          assessmentId: successor.assessment.id,
          patientId,
          enabled: true,
        },
        { filters: { phases: ["PHASE1"] }, pageSize: 10, cursor: null },
      ),
    ).resolves.toMatchObject({ total: 0, items: [] });
    const patientPresentation = await loadTrialCandidateAssessmentPresentation({
      assessmentId: successor.assessment.id,
      patientId,
      actorRole: "patient",
      audience: "patient",
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });
    const clinicianPresentation =
      await loadTrialCandidateAssessmentPresentation({
        assessmentId: successor.assessment.id,
        patientId,
        actorRole: "caregiver_oncologist",
        audience: "clinician",
        canViewSensitiveEvidence: false,
        canAppendDisposition: true,
      });
    expect(patientPresentation?.discoveryCoverage?.deferred).toBe(85);
    expect(patientPresentation?.discoveryAudit).toBeUndefined();
    expect(patientPresentation?.candidatePage).toMatchObject({ total: 60 });
    expect(patientPresentation?.candidatePage.items).toHaveLength(10);
    expect(clinicianPresentation?.discoveryAudit).toHaveLength(145);
    expect(
      await context.db.query.trialCandidateAssessmentPackages.findMany(),
    ).toHaveLength(1);
    const unchangedOriginal =
      await context.db.query.trialCandidateAssessments.findFirst({
        where: (fields, { eq }) => eq(fields.id, original.assessment.id),
      });
    expect({
      payload: unchangedOriginal?.payload,
      payloadDigest: unchangedOriginal?.payloadDigest,
    }).toEqual(originalBytes);
    for (const assessmentLimit of [5, 15]) {
      const bounded = await requestCurrentTrialCandidateAssessment(context.db, {
        patientId,
        actorRole: "caregiver_oncologist",
        assessmentLimit,
      });
      expect(bounded.assessment.candidates).toHaveLength(assessmentLimit);
      expect(bounded.assessment.discoveryCoverage).toMatchObject({
        discovered: 145,
        assessed: assessmentLimit,
        deferred: 145 - assessmentLimit,
      });
    }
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

  it("publishes the corrected v3 successor with procedural scope exclusion and governed evidence", async () => {
    const patientId = await seedPatient("Cholangiocarcinoma");
    await context.db
      .update(patientProfiles)
      .set({ diagnosisStage: "Stage IV", updatedAt: new Date() })
      .where(eq(patientProfiles.patientId, patientId));
    await seedSourceAdmission();
    Object.assign(context.env, {
      ENVIRONMENT: "staging",
      TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING: "true",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          studies: [
            {
              protocolSection: {
                identificationModule: {
                  nctId: "NCT04037007",
                  briefTitle: "Efficacy of Fistulotomy for Biliary Cannulation",
                },
                statusModule: {
                  overallStatus: "RECRUITING",
                  lastUpdatePostDateStruct: { date: "2026-08-20" },
                },
                designModule: {
                  studyType: "INTERVENTIONAL",
                  designInfo: { primaryPurpose: "TREATMENT" },
                },
                conditionsModule: { conditions: ["Cholangiocarcinoma"] },
                armsInterventionsModule: {
                  interventions: [
                    { name: "ERCP fistulotomy", type: "PROCEDURE" },
                  ],
                },
              },
            },
            {
              protocolSection: {
                identificationModule: {
                  nctId: "NCT04961788",
                  briefTitle:
                    "Toripalimab plus GEMOX for advanced cholangiocarcinoma",
                },
                statusModule: {
                  overallStatus: "RECRUITING",
                  lastUpdatePostDateStruct: { date: "2026-08-20" },
                },
                designModule: {
                  studyType: "INTERVENTIONAL",
                  phases: ["PHASE2"],
                  designInfo: { primaryPurpose: "TREATMENT" },
                },
                conditionsModule: { conditions: ["Cholangiocarcinoma"] },
                armsInterventionsModule: {
                  interventions: [
                    { name: "Toripalimab plus GEMOX", type: "DRUG" },
                  ],
                },
              },
            },
          ],
        }),
      ),
    );

    const result = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });
    const full = await createTrialCandidateAssessmentStore({
      db: context.db,
      artifacts: context.env.R2,
    }).loadFull({
      assessmentId: result.assessment.id,
      patientId,
      enabled: true,
    });

    expect(result.assessment.contractVersion).toBe(
      "trial-candidate-assessment/3",
    );
    expect(
      result.assessment.candidates.map((candidate) => candidate.sourceRecordId),
    ).toEqual(["NCT04961788"]);
    expect(full?.patientSnapshot.metadata).toMatchObject({
      schemaVersion: 3,
      manifestPolicyVersion: "patient-evidence-manifest/2",
    });
    expect(full?.patientSnapshot.evidence).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "disease",
          verification: "unverified",
        }),
        expect.objectContaining({ kind: "stage", verification: "unverified" }),
      ]),
    );
    expect(
      await context.db.query.trialCandidateAssessmentDiscoveryDecisions.findFirst(
        {
          where: (fields, { eq }) => eq(fields.sourceRecordId, "NCT04037007"),
        },
      ),
    ).toMatchObject({
      outcome: "scope-excluded",
      studyScope: "supportive-or-procedural",
      scopePolicyVersion: "oncology-study-scope/1",
    });
  });

  it("publishes v4 only under its staging flag with an explicit failed assessment summary", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    Object.assign(context.env, {
      ENVIRONMENT: "staging",
      TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING: "true",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          studies: [
            {
              protocolSection: {
                identificationModule: {
                  nctId: "NCT00000004",
                  briefTitle: "Cancer-directed treatment study",
                },
                statusModule: {
                  overallStatus: "RECRUITING",
                  lastUpdatePostDateStruct: { date: "2026-08-20" },
                },
                designModule: {
                  studyType: "INTERVENTIONAL",
                  phases: ["PHASE2"],
                  designInfo: { primaryPurpose: "TREATMENT" },
                },
                conditionsModule: {
                  conditions: ["Non-small cell lung cancer"],
                },
                armsInterventionsModule: {
                  interventions: [{ name: "Study drug", type: "DRUG" }],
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

    const result = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });
    const patientPresentation = await loadTrialCandidateAssessmentPresentation({
      assessmentId: result.assessment.id,
      patientId,
      actorRole: "patient",
      audience: "patient",
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });

    expect(result.assessment).toMatchObject({
      contractVersion: "trial-candidate-assessment/4",
      policyVersions: {
        patientEvidence: "patient-evidence-manifest/3",
        eligibilityAssessment: "eligibility-assessment/1",
        ranking: "ranking/3",
      },
      patientSnapshot: {
        metadata: {
          schemaVersion: 4,
          manifestPolicyVersion: "patient-evidence-manifest/3",
        },
      },
    });
    expect(result.assessment.candidates[0]?.eligibilityAssessment?.status).toBe(
      "failed",
    );
    expect(patientPresentation?.candidatePage.items[0]).toMatchObject({
      summaryOnly: true,
      reviewTier: null,
      criterionFindings: [],
      orderingFactors: [],
    });
  });

  it("publishes v5 with the governed v3 Patient Snapshot manifest", async () => {
    const patientId = await seedPatient();
    await seedSourceAdmission();
    Object.assign(context.env, {
      ENVIRONMENT: "staging",
      TRIAL_CANDIDATE_ASSESSMENT_V2_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V3_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V4_STAGING: "false",
      TRIAL_CANDIDATE_ASSESSMENT_V5_STAGING: "true",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          studies: [
            {
              protocolSection: {
                identificationModule: {
                  nctId: "NCT00000005",
                  briefTitle: "Cancer-directed treatment study",
                },
                statusModule: {
                  overallStatus: "RECRUITING",
                  lastUpdatePostDateStruct: { date: "2026-08-20" },
                },
                designModule: {
                  studyType: "INTERVENTIONAL",
                  phases: ["PHASE2"],
                  designInfo: { primaryPurpose: "TREATMENT" },
                },
                conditionsModule: {
                  conditions: ["Non-small cell lung cancer"],
                },
                armsInterventionsModule: {
                  interventions: [{ name: "Study drug", type: "DRUG" }],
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

    const result = await requestCurrentTrialCandidateAssessment(context.db, {
      patientId,
      actorRole: "caregiver_oncologist",
    });

    expect(result.assessment).toMatchObject({
      contractVersion: "trial-candidate-assessment/5",
      policyVersions: {
        discovery: "discovery-fit/3",
        patientEvidence: "patient-evidence-manifest/3",
        clinicalRelevance: "clinical-relevance/2",
        screeningOutlook: "screening-outlook/2",
        siteProximity: "site-proximity/1",
        ranking: "ranking/4",
        portfolio: "portfolio/2",
      },
      patientSnapshot: {
        metadata: {
          schemaVersion: 4,
          manifestPolicyVersion: "patient-evidence-manifest/3",
        },
      },
    });
    expect(result.assessment.candidates).toHaveLength(1);
    expect(result.assessment.candidates[0]).toMatchObject({
      clinicalRelevance: {
        factors: [
          expect.objectContaining({
            evidenceAuthority: "resolved-primary-disease",
          }),
        ],
      },
      screeningOutlook: {
        state: "possible-fit-confirmation-needed",
      },
    });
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
