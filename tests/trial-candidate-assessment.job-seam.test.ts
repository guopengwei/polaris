import { describe, expect, it } from "vitest";

import {
  applyModelCriterionFindings,
  buildAssessmentBenchmarkReport,
  clusterRegistryVersions,
  evaluateAssessmentLifecycle,
  evaluateReleaseTransition,
  evaluateShadowSignals,
  generateCandidateCorpus,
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
          logic: "all",
          deterministicRule: {
            factKind: "biomarker",
            operator: "contains",
            value: "EGFR L858R",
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
      patientEvidenceIds: input.snapshot.evidence.map((fact) => fact.id),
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

  it("unions every retrieval lane before assessment and accounts for partial failures", () => {
    const generated = generateCandidateCorpus({
      source: "ClinicalTrials.gov",
      startedAt: "2026-08-13T10:00:00.000Z",
      completedAt: "2026-08-13T10:03:00.000Z",
      lanes: [
        {
          id: "broad-disease",
          normalizedQueryDigest: "sha256:broad",
          pagesFetched: 2,
          records: [registryVersion(0), registryVersion(1)],
          retries: 0,
          stoppingReason: "source-exhausted",
          failure: null,
        },
        {
          id: "biomarker-expansion",
          normalizedQueryDigest: "sha256:biomarker",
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
      "sha256:broad",
      "sha256:biomarker",
    ]);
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
