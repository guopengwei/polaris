import { describe, expect, it } from "vitest";

import {
  adaptLegacyTrialMatch,
  applyModelCriterionFindings,
  buildAssessmentBenchmarkReport,
  clusterRegistryVersions,
  createReassessmentVersion,
  evaluateAssessmentLifecycle,
  evaluateReleaseTransition,
  evaluateShadowSignals,
  generateCandidateCorpus,
  isTrialCandidateAssessmentV2StagingEnabled,
  resolveAssessmentBoundaryAccess,
  resolveAssessmentGenerationBoundaryAccess,
  runShadowAssessment,
  runTrialCandidateAssessment,
  type TrialAssessmentJobInput,
} from "~/lib/trial-candidate-assessment";

const input: TrialAssessmentJobInput = {
  assessmentId: "assessment-1",
  createdAt: "2026-08-13T12:00:00.000Z",
  contractVersion: "trial-candidate-assessment/1",
  policyVersions: {
    conflict: "conflict/1",
    ranking: "ranking/1",
    portfolio: "portfolio/1",
    terminology: "ncit/2026-08",
  },
  snapshot: {
    id: "snapshot-1",
    patientId: "patient-1",
    createdAt: "2026-08-13T10:00:00.000Z",
    evidence: [
      {
        id: "fact-disease",
        kind: "disease",
        value: "Non-small cell lung cancer",
        verification: "verified",
        observedAt: "2026-08-01T00:00:00.000Z",
        precision: "exact",
        provenance: "pathology/report-1",
        contradiction: "none",
        permittedUse: "trial-screening",
      },
      {
        id: "fact-egfr",
        kind: "biomarker",
        value: "EGFR L858R positive",
        verification: "verified",
        observedAt: "2026-08-02T00:00:00.000Z",
        precision: "exact",
        provenance: "molecular/report-2",
        contradiction: "none",
        permittedUse: "trial-screening",
      },
    ],
    preferences: {
      maxTravelKm: 150,
      remote: "preferred",
      phases: ["PHASE2"],
      modalities: ["targeted-therapy"],
      recordedAt: "2026-08-13T09:00:00.000Z",
      source: "patient",
    },
  },
  sources: [
    {
      source: "ClinicalTrials.gov",
      status: "complete",
      queries: ["AREA[ConditionSearch](lung cancer)"],
      pagesFetched: 2,
      recordsSeen: 2,
      retainedRecords: 2,
      retries: 0,
      limits: [],
      failures: [],
      startedAt: "2026-08-13T10:01:00.000Z",
      completedAt: "2026-08-13T10:02:00.000Z",
    },
  ],
  registryVersions: [
    {
      id: "rv-1",
      source: "ClinicalTrials.gov",
      sourceRecordId: "NCT00000001",
      payloadDigest: "sha256:one",
      retrievedAt: "2026-08-13T10:02:00.000Z",
      sourceUpdatedAt: "2026-08-12T00:00:00.000Z",
      freshness: "current",
      recruitmentStatus: "RECRUITING",
      rawDiseaseTerms: ["Non-small cell lung cancer"],
      diseaseAnnotations: [
        {
          code: "C2926",
          label: "Lung Non-Small Cell Carcinoma",
          terminologyVersion: "ncit/2026-08",
          method: "curated",
          state: "exact",
          evidence: "Non-small cell lung cancer",
        },
      ],
      phases: ["PHASE2"],
      interventions: [
        {
          sourceName: "Osimertinib",
          type: "drug",
          modalities: ["targeted-therapy"],
          mechanisms: ["EGFR inhibitor"],
          targets: ["EGFR"],
          combination: false,
          provenance: "protocolSection.armsInterventionsModule",
        },
      ],
      sites: [
        {
          id: "site-1",
          name: "Example Cancer Center",
          status: "recruiting",
          country: "United States",
          city: "Seattle",
          latitude: 47.61,
          longitude: -122.33,
          precision: "city",
          remoteParticipation: "unknown",
          contacts: [],
        },
      ],
      criteria: [
        {
          id: "criterion-1",
          kind: "inclusion",
          text: "EGFR L858R mutation",
          sourceText: "- EGFR L858R mutation",
          logic: "all",
          deterministicRule: {
            factKind: "biomarker",
            operator: "contains",
            value: "EGFR L858R",
            comparisonVersion: "conflict-policy/1",
            approvedForVerifiedConflict: true,
            valueType: "coded-string",
            requiredPrecision: "exact",
            maximumEvidenceAgeDays: 365,
            allowedProvenancePrefixes: ["molecular/"],
          },
        },
        {
          id: "criterion-2",
          kind: "inclusion",
          text: "ECOG performance status 0 or 1",
          logic: "all",
        },
      ],
    },
    {
      id: "rv-2",
      source: "ClinicalTrials.gov",
      sourceRecordId: "NCT00000002",
      payloadDigest: "sha256:two",
      retrievedAt: "2026-08-13T10:02:00.000Z",
      freshness: "aging",
      rawDiseaseTerms: ["Lung cancer"],
      diseaseAnnotations: [],
      phases: ["PHASE1"],
      interventions: [],
      sites: [],
      criteria: [
        {
          id: "criterion-3",
          kind: "exclusion",
          text: "EGFR activating mutation",
          logic: "all",
          deterministicRule: {
            factKind: "biomarker",
            operator: "contains",
            value: "EGFR L858R",
            comparisonVersion: "conflict-policy/1",
            approvedForVerifiedConflict: true,
            valueType: "coded-string",
            requiredPrecision: "exact",
            maximumEvidenceAgeDays: 365,
            allowedProvenancePrefixes: ["molecular/"],
          },
        },
      ],
    },
  ],
};

function registryVersion(index: number) {
  const version = input.registryVersions[index];
  if (!version) throw new Error(`missing registry fixture ${index}`);
  return version;
}

function snapshotEvidence(index: number) {
  const evidence = input.snapshot.evidence[index];
  if (!evidence) throw new Error(`missing evidence fixture ${index}`);
  return evidence;
}

describe("job-to-assessment seam", () => {
  it("enables v2 generation only for the exact staging flag", () => {
    expect(
      isTrialCandidateAssessmentV2StagingEnabled({
        environment: "staging",
        flag: "true",
      }),
    ).toBe(true);
    expect(
      isTrialCandidateAssessmentV2StagingEnabled({
        environment: "production",
        flag: "true",
      }),
    ).toBe(false);
    expect(
      isTrialCandidateAssessmentV2StagingEnabled({
        environment: "staging",
        flag: "TRUE",
      }),
    ).toBe(false);
  });

  it("keeps closed studies and missing criteria out of the active v1 portfolio", () => {
    const open = input.registryVersions[0];
    if (!open) throw new Error("missing-study-fixture");
    const result = runTrialCandidateAssessment({
      ...input,
      registryVersions: [
        { ...open, id: "closed", recruitmentStatus: "COMPLETED", criteria: [] },
        {
          ...open,
          id: "invitation",
          sites: open.sites.map((site) => ({
            ...site,
            status: "ENROLLING_BY_INVITATION",
          })),
        },
        { ...open, id: "no-criteria", criteria: [] },
        open,
      ],
    });
    expect(result.candidates[0]?.registryVersionId).toBe(open.id);
    expect(result.portfolio.map((item) => item.registryVersionId)).toEqual([
      open.id,
    ]);
  });

  it("produces a deterministic, version-bound portfolio without a public score", () => {
    const first = runTrialCandidateAssessment(input);
    const replay = runTrialCandidateAssessment(input);

    expect(replay).toEqual(first);
    expect(first.snapshotId).toBe("snapshot-1");
    expect(first.registryVersionIds).toEqual(["rv-1", "rv-2"]);
    expect(first.candidates.map((candidate) => candidate.reviewTier)).toEqual([
      "review-first",
      "lower-priority-or-conflicts",
    ]);
    expect(
      first.portfolio.map((candidate) => candidate.registryVersionId),
    ).toEqual(["rv-1"]);
    expect(
      first.candidates[0]?.criterionFindings.map((finding) => finding.state),
    ).toEqual(["met", "unknown"]);
    expect(first.candidates[1]?.verifiedConflicts).toHaveLength(1);
    expect(first.candidates[1]?.criterionFindings[0]?.state).toBe("met");
    expect(first.candidates[0]?.criterionFindings[0]).toMatchObject({
      registryCriterionText: "- EGFR L858R mutation",
      plainLanguageExplanation:
        "The study requires the trial site to confirm: EGFR L858R mutation",
    });
    expect(JSON.stringify(first)).not.toContain("rankingScore");
    expect(JSON.stringify(first)).not.toContain("eligibilityProbability");
  });

  it("fails closed when snapshot evidence is not governed", () => {
    expect(() =>
      runTrialCandidateAssessment({
        ...input,
        snapshot: {
          ...input.snapshot,
          evidence: [
            {
              ...snapshotEvidence(0),
              provenance: "",
            },
          ],
        },
      }),
    ).toThrow("invalid-patient-snapshot-evidence");
  });

  it("clusters only explicit cross-registration identities", () => {
    const clustered = clusterRegistryVersions([
      registryVersion(0),
      {
        ...registryVersion(1),
        source: "AdmittedRegistry",
        sourceRecordId: "AR-22",
        linkedIdentifiers: [
          {
            source: "ClinicalTrials.gov",
            identifier: "NCT00000001",
            rationale: "source-published secondary identifier",
          },
        ],
      },
      {
        ...registryVersion(1),
        id: "rv-3",
        sourceRecordId: "NCT00000003",
        title: registryVersion(0).title,
      },
    ]);

    expect(clustered[0]?.records.map((record) => record.id).sort()).toEqual([
      "rv-1",
      "rv-2",
    ]);
    expect(clustered[1]?.records.map((record) => record.id)).toEqual(["rv-3"]);
  });

  it("turns incomplete or hallucinated model output into unknown findings", () => {
    const result = applyModelCriterionFindings({
      criteria: registryVersion(0).criteria,
      patientEvidence: input.snapshot.evidence,
      registryVersionId: "rv-1",
      modelVersion: "model/1",
      outputs: [
        {
          criterionId: "criterion-1",
          state: "met",
          patientEvidenceRefs: ["invented-fact"],
          registryEvidenceRef: "rv-1#criterion-1",
        },
      ],
    });

    expect(result.map((finding) => finding.state)).toEqual([
      "unknown",
      "unknown",
    ]);
    expect(result[0]?.missingEvidence).toContain(
      "Model output failed evidence validation",
    );
    expect(result[1]?.missingEvidence).toContain(
      "Model output omitted this criterion",
    );
  });

  it("integrates complete model findings while failing missing output closed", () => {
    const result = runTrialCandidateAssessment({
      ...input,
      modelAssessment: {
        modelVersion: "model/1",
        outputsByRegistryVersion: {
          "rv-1": [
            {
              criterionId: "criterion-1",
              state: "met",
              patientEvidenceRefs: ["fact-biomarker"],
              registryEvidenceRef: "rv-1#criterion-1",
            },
            {
              criterionId: "criterion-2",
              state: "not_met",
              patientEvidenceRefs: ["fact-disease"],
              registryEvidenceRef: "rv-1#criterion-2",
            },
          ],
          "rv-2": null,
        },
      },
    });

    expect(result.generatedBy).toBe("mixed");
    expect(result.candidates[0]?.criterionFindings[1]).toMatchObject({
      state: "not_met",
      method: "model-assisted",
      methodVersion: "model/1",
    });
    expect(result.candidates[1]?.verifiedConflicts).toHaveLength(1);
  });

  it("never promotes a model-only exclusion match", () => {
    const exclusionVersion = {
      ...registryVersion(1),
      criteria: [
        {
          id: "model-exclusion",
          kind: "exclusion" as const,
          text: "Prior EGFR therapy",
          logic: "all" as const,
        },
      ],
    };
    const result = runTrialCandidateAssessment({
      ...input,
      registryVersions: [exclusionVersion],
      modelAssessment: {
        modelVersion: "model/1",
        outputsByRegistryVersion: {
          "rv-2": [
            {
              criterionId: "model-exclusion",
              state: "met",
              patientEvidenceRefs: ["fact-egfr"],
              registryEvidenceRef: "rv-2#model-exclusion",
            },
          ],
        },
      },
    });

    expect(result.candidates[0]?.reviewTier).toBe(
      "lower-priority-or-conflicts",
    );
    expect(result.candidates[0]?.verifiedConflicts).toEqual([]);
    expect(result.portfolio).toEqual([]);
  });

  it("adapts a legacy score-first row without carrying its score forward", () => {
    const legacy = adaptLegacyTrialMatch({
      id: "legacy-row-1",
      patientId: "patient-1",
      nctId: "NCT00000001",
      trialTitle: "Historical trial",
      phase: "PHASE2",
      trialStatus: "RECRUITING",
      location: "Seattle",
      missingInformation: "Current ECOG status",
      matchedAt: new Date("2025-01-01T00:00:00.000Z"),
      promptVersion: 2,
      schemaVersion: 3,
    });

    expect(legacy.lifecycle).toBe("legacy");
    expect(legacy.candidates[0]?.reviewTier).toBe("possible-with-questions");
    expect(JSON.stringify(legacy)).not.toContain("rankingScore");
    expect(JSON.stringify(legacy)).not.toContain('"score"');
  });

  it("refuses to manufacture conflicts from an unapproved comparison", () => {
    const exclusion = registryVersion(1).criteria[0];
    if (!exclusion?.deterministicRule) {
      throw new Error("missing exclusion criterion fixture");
    }
    const result = runTrialCandidateAssessment({
      ...input,
      registryVersions: [
        {
          ...registryVersion(1),
          criteria: [
            {
              ...exclusion,
              deterministicRule: {
                ...exclusion.deterministicRule,
                approvedForVerifiedConflict: false,
              },
            },
          ],
        },
      ],
    });

    expect(result.candidates[0]?.verifiedConflicts).toEqual([]);
    expect(result.candidates[0]?.criterionFindings[0]?.state).toBe("unknown");
  });

  it("reports deterministic benchmarks without treating them as clinical validation", async () => {
    const report = await buildAssessmentBenchmarkReport(input);

    expect(report.disclaimer).toContain("not clinical validation");
    expect(report.assessmentId).toBe("assessment-1");
    expect(report.metrics.candidatesRetained).toBe(2);
    expect(report.metrics.verifiedConflicts).toBe(1);
    expect(report.fixtureDigest).toMatch(/^sha256:/);
  });

  it("keeps shadow output from influencing released presentation", () => {
    const shadow = runShadowAssessment(input, {
      releasedAssessmentId: "legacy-1",
    });

    expect(shadow.influenceAllowed).toBe(false);
    expect(shadow.releasedAssessmentId).toBe("legacy-1");
    expect(shadow.telemetry).not.toHaveProperty("patientId");
    expect(shadow.telemetry.candidateCount).toBe(2);
  });

  it("restricts generation to administrators outside active production use", () => {
    expect(
      resolveAssessmentGenerationBoundaryAccess({
        environment: "development",
        releaseState: "disabled",
        actorRole: "admin",
      }),
    ).toBe(true);
    expect(
      resolveAssessmentGenerationBoundaryAccess({
        environment: "production",
        releaseState: "shadow",
        actorRole: "admin",
      }),
    ).toBe(true);
    expect(
      resolveAssessmentGenerationBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "admin",
      }),
    ).toBe(false);
    expect(
      resolveAssessmentGenerationBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "caregiver_oncologist",
        ownerActivationApproved: true,
      }),
    ).toBe(true);
    expect(
      resolveAssessmentGenerationBoundaryAccess({
        environment: "development",
        releaseState: "disabled",
        actorRole: "patient",
      }),
    ).toBe(false);
  });

  it("opens patient-scoped presentation after explicit owner activation", () => {
    expect(
      resolveAssessmentBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "patient",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: true,
        ownerActivationApproved: true,
      }),
    ).toBe(true);
    expect(
      resolveAssessmentBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "patient",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: true,
        ownerActivationApproved: false,
      }),
    ).toBe(false);
    expect(
      resolveAssessmentBoundaryAccess({
        environment: "production",
        releaseState: "active",
        actorRole: "patient",
        patientInLimitedCohort: false,
        releaseEvidenceVerified: false,
        ownerActivationApproved: true,
      }),
    ).toBe(false);
  });

  it("requires attributable, fresh human approvals before activation", () => {
    expect(
      evaluateReleaseTransition({
        from: "shadow",
        to: "active",
        now: "2026-08-13T12:00:00.000Z",
        evidence: {
          benchmarkVersion: "benchmark/1",
          conformanceVersion: "conformance/1",
          monitoringReady: true,
          rollbackReady: true,
          sourceHealth: "healthy",
          approvals: [],
        },
      }),
    ).toEqual({ allowed: false, reasons: ["human-approvals-missing"] });
  });

  it("marks material evidence or protocol changes stale without rewriting history", () => {
    expect(
      evaluateAssessmentLifecycle({
        current: "current",
        snapshotChanged: true,
        registryPayloadChanged: false,
        preferenceChanged: false,
        policyChanged: false,
        failure: false,
      }),
    ).toBe("stale");
    expect(
      evaluateAssessmentLifecycle({
        current: "legacy",
        snapshotChanged: true,
        registryPayloadChanged: true,
        preferenceChanged: true,
        policyChanged: true,
        failure: false,
      }),
    ).toBe("legacy");
  });

  it("creates reassessments under a new immutable identifier", () => {
    const previous = runTrialCandidateAssessment(input);
    const reassessment = createReassessmentVersion({
      previous,
      nextInput: { ...input, assessmentId: "assessment-2" },
    });

    expect(reassessment.previousLifecycle).toBe("superseded");
    expect(reassessment.assessment.id).toBe("assessment-2");
    expect(previous.lifecycle).toBe("current");
    expect(() =>
      createReassessmentVersion({ previous, nextInput: input }),
    ).toThrow("reassessment-requires-new-immutable-id");
  });

  it("unions every retrieval lane before assessment and accounts for partial failures", () => {
    const generated = generateCandidateCorpus({
      source: "ClinicalTrials.gov",
      startedAt: "2026-08-13T10:00:00.000Z",
      completedAt: "2026-08-13T10:03:00.000Z",
      lanes: [
        {
          id: "broad-disease",
          normalizedQueryDigest: `sha256:${"a".repeat(64)}`,
          pagesFetched: 2,
          records: [registryVersion(0), registryVersion(1)],
          retries: 0,
          stoppingReason: "source-exhausted",
          failure: null,
        },
        {
          id: "biomarker-expansion",
          normalizedQueryDigest: `sha256:${"b".repeat(64)}`,
          pagesFetched: 1,
          records: [registryVersion(0)],
          retries: 1,
          stoppingReason: "upstream-failure",
          failure: "upstream unavailable",
        },
      ],
    });

    expect(generated.registryVersions.map((version) => version.id)).toEqual([
      "rv-1",
      "rv-2",
    ]);
    expect(generated.coverage.status).toBe("partial");
    expect(generated.coverage.pagesFetched).toBe(3);
    expect(generated.coverage.recordsSeen).toBe(3);
    expect(generated.coverage.retainedRecords).toBe(2);
    expect(generated.coverage.queries).toEqual([
      `sha256:${"a".repeat(64)}`,
      `sha256:${"b".repeat(64)}`,
    ]);
    expect(() =>
      generateCandidateCorpus({
        source: "ClinicalTrials.gov",
        startedAt: "2026-08-13T10:00:00.000Z",
        completedAt: "2026-08-13T10:03:00.000Z",
        lanes: [
          {
            id: "unsafe-query",
            normalizedQueryDigest: "lung cancer EGFR",
            pagesFetched: 0,
            records: [],
            retries: 0,
            stoppingReason: "source-exhausted",
            failure: null,
          },
        ],
      }),
    ).toThrow("coverage-query-must-be-digested");
  });

  it("alerts on shadow schema drift and source degradation without PHI", () => {
    const result = evaluateShadowSignals({
      candidateCount: 2,
      unknownFindingCount: 1,
      sourceFailureCount: 1,
      contractVersion: "unexpected/2",
      expectedContractVersion: "trial-candidate-assessment/1",
      latencyMs: 35_000,
      maximumLatencyMs: 30_000,
    });

    expect(result.shutdownRecommended).toBe(true);
    expect(result.alerts).toEqual([
      "assessment-contract-drift",
      "source-degradation",
      "latency-threshold-exceeded",
    ]);
    expect(result).not.toHaveProperty("patientId");
  });
});
