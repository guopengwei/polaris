import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  trialCandidateAssessmentCandidateIndex,
  trialCandidateAssessmentDiscoveryDecisions,
  trialCandidateAssessmentPackages,
  trialCandidateAssessments,
  user,
} from "~/lib/database/schema";
import {
  applyDiscoveryFitPolicy,
  createTrialCandidateAssessmentStore,
  type RegistryVersion,
  runTrialCandidateAssessment,
  TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
  type TrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";
import { matchesTrialSites } from "~/lib/trial-recruitment";
import { createTestContext } from "./utils/test-env";

function v1Assessment(patientId: string): TrialCandidateAssessment {
  return {
    id: "assessment-store-v1",
    patientId,
    snapshotId: "snapshot-store-v1",
    createdAt: "2026-08-22T00:00:00.000Z",
    contractVersion: "trial-candidate-assessment/1",
    lifecycle: "current",
    policyVersions: {
      conflict: "conflict/1",
      ranking: "ranking/1",
      portfolio: "portfolio/1",
      terminology: "terminology/1",
    },
    patientSnapshot: {
      id: "snapshot-store-v1",
      patientId,
      createdAt: "2026-08-21T00:00:00.000Z",
      evidence: [],
    },
    registryVersions: [],
    registryVersionIds: [],
    coverage: [],
    candidates: [],
    portfolio: [],
    sourceWarnings: [],
    generatedBy: "deterministic",
  };
}

describe("Trial Candidate Assessment store", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    await context.db.delete(trialCandidateAssessmentDiscoveryDecisions).run();
    await context.db.delete(trialCandidateAssessmentCandidateIndex).run();
    await context.db.delete(trialCandidateAssessments).run();
    await context.db.delete(trialCandidateAssessmentPackages).run();
    await context.db.delete(user).run();
  });

  afterAll(() => context.dispose());

  it("keeps v1 inline rows byte-compatible through the store seam", async () => {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Store Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    const assessment = v1Assessment(patientId);
    const expectedPayload = JSON.stringify(assessment);
    const store = createTrialCandidateAssessmentStore({
      db: context.db,
      artifacts: context.env.R2,
    });

    await store.publish({
      assessment,
      discoveredRegistryVersions: [],
      discoveryDecisions: [],
    });

    await expect(
      store.loadFull({
        assessmentId: assessment.id,
        patientId,
        enabled: true,
      }),
    ).resolves.toEqual(assessment);
    const row = await context.db.query.trialCandidateAssessments.findFirst();
    expect(row?.payload).toBe(expectedPayload);
    expect(row).not.toHaveProperty("packageId", expect.any(String));
  });

  it("publishes and verifies a v2 package without a D1 clinical payload", async () => {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "V2 Store Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    const snapshot = {
      id: "snapshot-store-v2",
      patientId,
      createdAt: "2026-08-21T00:00:00.000Z",
      evidence: [
        {
          id: "disease-v2",
          kind: "disease",
          value: "Non-small cell lung cancer",
          verification: "verified" as const,
          observedAt: "2026-08-20T00:00:00.000Z",
          precision: "exact" as const,
          provenance: "clinician:diagnosis",
          contradiction: "none" as const,
          permittedUse: "trial-screening" as const,
        },
      ],
    };
    const registryVersion: RegistryVersion = {
      id: "registry-store-v2",
      source: "ClinicalTrials.gov",
      sourceRecordId: "NCT00000011",
      title: "NSCLC treatment study",
      payloadDigest: `sha256:${"b".repeat(64)}`,
      retrievedAt: "2026-08-22T00:00:00.000Z",
      freshness: "current",
      recruitmentStatus: "RECRUITING",
      studyType: "INTERVENTIONAL",
      primaryPurpose: "TREATMENT",
      rawDiseaseTerms: ["Non-small cell lung cancer"],
      diseaseAnnotations: [],
      phases: ["PHASE2"],
      interventions: [],
      sites: [],
      criteria: [],
    };
    const deferredVersion: RegistryVersion = {
      ...registryVersion,
      id: "registry-store-v2-deferred",
      sourceRecordId: "NCT00000012",
      title: "Unrelated completed study",
      rawDiseaseTerms: ["Melanoma"],
      recruitmentStatus: "COMPLETED",
      payloadDigest: `sha256:${"c".repeat(64)}`,
    };
    const discovery = applyDiscoveryFitPolicy({
      snapshot,
      registryVersions: [registryVersion, deferredVersion],
      laneProvenanceByRegistryVersion: {
        [registryVersion.id]: ["broad-disease-1"],
        [deferredVersion.id]: ["broad-disease-1"],
      },
    });
    const assessment = {
      ...runTrialCandidateAssessment({
        assessmentId: "assessment-store-v2",
        createdAt: "2026-08-22T00:00:00.000Z",
        contractVersion: TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
        policyVersions: {
          conflict: "conflict/1",
          ranking: "ranking/1",
          portfolio: "portfolio/1",
          terminology: "terminology/1",
          discovery: "discovery-fit/1",
        },
        snapshot,
        sources: [
          {
            source: "ClinicalTrials.gov",
            status: "complete",
            queries: [`sha256:${"d".repeat(64)}`],
            pagesFetched: 1,
            recordsSeen: 2,
            retainedRecords: 2,
            retries: 0,
            limits: [],
            failures: [],
            startedAt: "2026-08-22T00:00:00.000Z",
            completedAt: "2026-08-22T00:01:00.000Z",
          },
        ],
        registryVersions: discovery.registryVersions,
      }),
      discoveryCoverage: discovery.coverage,
    };
    const store = createTrialCandidateAssessmentStore({
      db: context.db,
      artifacts: context.env.R2,
    });

    const packageValue = {
      assessment,
      discoveredRegistryVersions: [registryVersion, deferredVersion],
      discoveryDecisions: discovery.decisions,
    };
    await store.publish(packageValue);
    await expect(store.publish(packageValue)).resolves.toBeUndefined();

    const full = await store.loadFull({
      assessmentId: assessment.id,
      patientId,
      enabled: true,
    });
    expect(full).toEqual({
      ...assessment,
      discoveredRegistryVersions: [registryVersion, deferredVersion],
      discoveryDecisions: discovery.decisions,
    });
    const row = await context.db.query.trialCandidateAssessments.findFirst();
    expect(row).toMatchObject({
      packageId: assessment.id,
      storageFormat: "r2-package-gzip/1",
    });
    expect(row?.payload.length).toBeLessThan(100);
    const manifest =
      await context.db.query.trialCandidateAssessmentPackages.findFirst();
    expect(manifest).toMatchObject({
      expectedCandidateCount: 1,
      expectedDecisionCount: 2,
    });
    await expect(
      context.env.R2.head(manifest?.packageArtifactKey ?? "missing"),
    ).resolves.toBeTruthy();
    expect(
      await context.db.query.trialCandidateAssessmentCandidateIndex.findMany(),
    ).toHaveLength(1);
    expect(
      await context.db.query.trialCandidateAssessmentDiscoveryDecisions.findMany(),
    ).toHaveLength(2);

    const artifactReads: string[] = [];
    const countedArtifacts = new Proxy(context.env.R2, {
      get(target, property) {
        if (property === "get") {
          return async (key: string) => {
            artifactReads.push(key);
            return target.get(key);
          };
        }
        const value = Reflect.get(target, property);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const overviewStore = createTrialCandidateAssessmentStore({
      db: context.db,
      artifacts: countedArtifacts,
    });
    const overview = await overviewStore.loadOverview(
      {
        assessmentId: assessment.id,
        patientId,
        enabled: true,
      },
      { filters: {}, pageSize: 10, cursor: null },
    );
    const candidateIndex =
      await context.db.query.trialCandidateAssessmentCandidateIndex.findFirst();

    expect(overview?.candidatePage).toMatchObject({
      total: 1,
      nextCursor: null,
    });
    expect(overview?.assessment.discoveryDecisions).toEqual(
      discovery.decisions,
    );
    expect(artifactReads).toEqual([candidateIndex?.artifactKey]);
    expect(artifactReads).not.toContain(manifest?.packageArtifactKey);

    const failedAssessment = {
      ...assessment,
      id: "assessment-store-v2-upload-failure",
    };
    const failingArtifacts = new Proxy(context.env.R2, {
      get(target, property) {
        if (property === "put") {
          return async () => {
            throw new Error(JSON.stringify(failedAssessment));
          };
        }
        const value = Reflect.get(target, property);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    await expect(
      createTrialCandidateAssessmentStore({
        db: context.db,
        artifacts: failingArtifacts,
      }).publish({ ...packageValue, assessment: failedAssessment }),
    ).rejects.toThrow("trial-assessment-store-artifact-failed");
    expect(
      await context.db.query.trialCandidateAssessments.findFirst({
        where: (fields, { eq }) => eq(fields.id, failedAssessment.id),
      }),
    ).toBeUndefined();
    expect(
      await context.db.query.trialCandidateAssessmentPackages.findFirst({
        where: (fields, { eq }) => eq(fields.id, failedAssessment.id),
      }),
    ).toBeTruthy();

    if (!manifest) throw new Error("missing package manifest fixture");
    await context.env.R2.put(manifest.packageArtifactKey, "malformed");
    await expect(
      store.loadFull({
        assessmentId: assessment.id,
        patientId,
        enabled: true,
      }),
    ).rejects.toThrow("trial-assessment-store-integrity-failure");
    await expect(
      store.loadFull({
        assessmentId: assessment.id,
        patientId: randomUUID(),
        enabled: true,
      }),
    ).resolves.toBeNull();
  });

  it("round-trips and filters the v5 three-answer index", async () => {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "V5 Store Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    const registryVersion: RegistryVersion = {
      id: "registry-store-v5",
      source: "ClinicalTrials.gov",
      sourceRecordId: "NCT00000051",
      title: "Exact NSCLC treatment study",
      payloadDigest: `sha256:${"5".repeat(64)}`,
      retrievedAt: "2026-08-23T00:00:00.000Z",
      sourceUpdatedAt: "2026-08-22T00:00:00.000Z",
      freshness: "current",
      recruitmentStatus: "RECRUITING",
      studyType: "INTERVENTIONAL",
      primaryPurpose: "TREATMENT",
      rawDiseaseTerms: ["Non-small cell lung cancer"],
      diseaseAnnotations: [],
      phases: ["PHASE2"],
      interventions: [],
      sites: [],
      criteria: [
        {
          id: "criterion-v5",
          kind: "inclusion",
          text: "ECOG 0 or 1",
          logic: "all",
        },
      ],
    };
    const snapshot = {
      id: "snapshot-store-v5",
      patientId,
      createdAt: "2026-08-23T00:00:00.000Z",
      evidence: [
        {
          id: "disease-v5",
          kind: "disease",
          value: "Non-small cell lung cancer",
          verification: "verified" as const,
          observedAt: "2026-08-22T00:00:00.000Z",
          precision: "exact" as const,
          provenance: "pathology/report-v5",
          contradiction: "none" as const,
          permittedUse: "trial-screening" as const,
        },
      ],
    };
    const assessment = {
      ...runTrialCandidateAssessment({
        assessmentId: "assessment-store-v5",
        createdAt: "2026-08-23T00:00:00.000Z",
        contractVersion: "trial-candidate-assessment/5",
        policyVersions: {
          conflict: "conflict/1",
          ranking: "ranking/4",
          portfolio: "portfolio/2",
          terminology: "terminology/1",
          discovery: "discovery-fit/3",
          patientEvidence: "patient-evidence-manifest/3",
          studyScope: "oncology-study-scope/1",
          eligibilityParser: "eligibility-parser/2",
          clinicalRelevance: "clinical-relevance/2",
          screeningOutlook: "screening-outlook/2",
          siteProximity: "site-proximity/1",
        },
        snapshot,
        sources: [],
        registryVersions: [registryVersion],
      }),
      discoveryCoverage: {
        discovered: 1,
        scopeExcluded: 0,
        assessed: 1,
        deferred: 0,
        overrideRetained: 0,
      },
    };
    const discoveryDecision = {
      registryVersionId: registryVersion.id,
      sourceRecordId: registryVersion.sourceRecordId,
      policyVersion: "discovery-fit/3" as const,
      score: 100,
      factors: [],
      outcome: "retained" as const,
      reasons: ["clinical-relevance-gate-met"],
      laneProvenance: ["exact-disease"],
      payloadDigest: registryVersion.payloadDigest,
      basketOverride: false,
    };
    const store = createTrialCandidateAssessmentStore({
      db: context.db,
      artifacts: context.env.R2,
    });

    await store.publish({
      assessment,
      discoveredRegistryVersions: [registryVersion],
      discoveryDecisions: [discoveryDecision],
    });
    const overview = await store.loadOverview(
      { assessmentId: assessment.id, patientId, enabled: true },
      {
        filters: {
          query: "NCT00000051",
          screeningOutlooks: ["possible-fit-confirmation-needed"],
        },
        pageSize: 10,
        cursor: null,
      },
    );

    expect(overview?.candidatePage.total).toBe(1);
    expect(overview?.candidatePage.items[0]?.candidate).toMatchObject({
      canonicalRank: 1,
      clinicalRelevance: { strength: "source-exact-unmapped" },
      screeningOutlook: { state: "possible-fit-confirmation-needed" },
      recruitingSiteProximity: { status: "abstained" },
    });
    expect(overview?.assessment.discoveryDecisions).toEqual([
      discoveryDecision,
    ]);
  });

  it("round trips a source corpus larger than 15 MB without a large D1 row", async () => {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Large Package Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    const base = v1Assessment(patientId);
    const largeVersion: RegistryVersion = {
      id: "registry-large-package",
      source: "ClinicalTrials.gov",
      sourceRecordId: "NCT00000099",
      title: "Large immutable source record",
      detailedDescription: "x".repeat(16 * 1024 * 1024),
      payloadDigest: `sha256:${"f".repeat(64)}`,
      retrievedAt: "2026-08-22T00:00:00.000Z",
      freshness: "current",
      recruitmentStatus: "COMPLETED",
      studyType: "INTERVENTIONAL",
      primaryPurpose: "TREATMENT",
      rawDiseaseTerms: ["Unrelated disease"],
      diseaseAnnotations: [],
      phases: [],
      interventions: [],
      sites: [],
      criteria: [],
    };
    const discovery = applyDiscoveryFitPolicy({
      snapshot: base.patientSnapshot,
      registryVersions: [largeVersion],
      laneProvenanceByRegistryVersion: {
        [largeVersion.id]: ["broad-disease-1"],
      },
    });
    const assessment: TrialCandidateAssessment = {
      ...base,
      id: "assessment-store-large-v2",
      snapshotId: base.patientSnapshot.id,
      contractVersion: TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
      policyVersions: {
        ...base.policyVersions,
        discovery: "discovery-fit/1",
      },
      discoveryCoverage: discovery.coverage,
    };
    const store = createTrialCandidateAssessmentStore({
      db: context.db,
      artifacts: context.env.R2,
    });

    await store.publish({
      assessment,
      discoveredRegistryVersions: [largeVersion],
      discoveryDecisions: discovery.decisions,
    });
    const full = await store.loadFull({
      assessmentId: assessment.id,
      patientId,
      enabled: true,
    });

    expect(
      full?.discoveredRegistryVersions?.[0]?.detailedDescription?.length,
    ).toBe(16 * 1024 * 1024);
    const d1Rows = [
      ...(await context.db.query.trialCandidateAssessments.findMany()),
      ...(await context.db.query.trialCandidateAssessmentPackages.findMany()),
      ...(await context.db.query.trialCandidateAssessmentCandidateIndex.findMany()),
      ...(await context.db.query.trialCandidateAssessmentDiscoveryDecisions.findMany()),
    ];
    expect(
      Math.max(
        ...d1Rows.map(
          (row) => new TextEncoder().encode(JSON.stringify(row)).length,
        ),
      ),
    ).toBeLessThan(2_000_000);
  }, 20_000);
});

it("requires recruitment, country, and distance on one site", () => {
  const sites = [
    { id: "here", country: "Canada", status: "planned", distanceKm: 3 },
    {
      id: "far",
      country: "United States",
      status: "recruiting",
      distanceKm: 500,
    },
  ];
  expect(
    matchesTrialSites(sites, {
      countries: ["Canada"],
      recruitmentStatuses: ["recruiting"],
    }),
  ).toBe(false);
  expect(
    matchesTrialSites(sites, {
      maximumDistanceKm: 10,
      recruitmentStatuses: ["recruiting"],
    }),
  ).toBe(false);
  expect(
    matchesTrialSites(sites, {
      countries: ["United States"],
      recruitmentStatuses: ["recruiting"],
    }),
  ).toBe(true);
});
