import { describe, expect, it } from "vitest";

import {
  applyDiscoveryFitPolicy,
  DISCOVERY_FIT_POLICY_VERSION,
  evaluateDiscoveryFit,
  type PatientSnapshot,
  passesDiscoveryFitCutoff,
  type RegistryVersion,
} from "~/lib/trial-candidate-assessment";

const snapshot: PatientSnapshot = {
  id: "snapshot-discovery-fit",
  patientId: "patient-discovery-fit",
  createdAt: "2026-08-22T00:00:00.000Z",
  evidence: [
    {
      id: "disease",
      kind: "disease",
      value: "Non-small cell lung cancer",
      verification: "verified",
      observedAt: "2026-08-20T00:00:00.000Z",
      precision: "exact",
      provenance: "clinician:diagnosis",
      contradiction: "none",
      permittedUse: "trial-screening",
    },
    {
      id: "biomarker",
      kind: "biomarker",
      value: "PD-L1 positive",
      verification: "verified",
      observedAt: "2026-08-20T00:00:00.000Z",
      precision: "exact",
      provenance: "pathology:report",
      contradiction: "none",
      permittedUse: "trial-screening",
    },
    {
      id: "mutation",
      kind: "mutation",
      value: "KRAS G12C",
      verification: "verified",
      observedAt: "2026-08-20T00:00:00.000Z",
      precision: "exact",
      provenance: "molecular:report",
      contradiction: "none",
      permittedUse: "trial-screening",
    },
    {
      id: "stage",
      kind: "stage",
      value: "Stage IV",
      verification: "verified",
      observedAt: "2026-08-20T00:00:00.000Z",
      precision: "exact",
      provenance: "clinician:staging",
      contradiction: "none",
      permittedUse: "trial-screening",
    },
  ],
};

const registryVersion: RegistryVersion = {
  id: "registry-version-discovery-fit",
  source: "ClinicalTrials.gov",
  sourceRecordId: "NCT00000001",
  title: "Targeted therapy for KRAS G12C NSCLC",
  payloadDigest: `sha256:${"a".repeat(64)}`,
  retrievedAt: "2026-08-22T00:00:00.000Z",
  freshness: "current",
  recruitmentStatus: "RECRUITING",
  studyType: "INTERVENTIONAL",
  primaryPurpose: "TREATMENT",
  rawDiseaseTerms: ["Non-small cell lung cancer"],
  diseaseAnnotations: [],
  phases: ["PHASE2"],
  interventions: [
    {
      sourceName: "KRAS G12C targeted therapy",
      type: "DRUG",
      modalities: ["targeted therapy"],
      mechanisms: [],
      targets: ["KRAS G12C", "PD-L1"],
      combination: false,
      provenance: "NCT00000001#interventions",
    },
  ],
  sites: [],
  criteria: [
    {
      id: "criterion-biomarker",
      kind: "inclusion",
      text: "PD-L1 positive, KRAS G12C, Stage IV",
      logic: "all",
    },
  ],
};

function snapshotEvidence(index: number) {
  const evidence = snapshot.evidence[index];
  if (!evidence) throw new Error(`missing snapshot evidence ${index}`);
  return evidence;
}

describe("discovery-fit/1", () => {
  it("uses an inclusive cutoff at 45", () => {
    expect(passesDiscoveryFitCutoff(44)).toBe(false);
    expect(passesDiscoveryFitCutoff(45)).toBe(true);
  });

  it("deterministically scores only governed discovery signals", () => {
    const input = {
      snapshot,
      registryVersion,
      laneProvenance: ["broad-disease-1", "optional-expansion-1"],
    };

    const first = evaluateDiscoveryFit(input);
    const replay = evaluateDiscoveryFit(input);

    expect(replay).toEqual(first);
    expect(first).toMatchObject({
      policyVersion: DISCOVERY_FIT_POLICY_VERSION,
      score: 95,
      outcome: "retained",
      basketOverride: false,
      laneProvenance: ["broad-disease-1", "optional-expansion-1"],
      payloadDigest: registryVersion.payloadDigest,
    });
    expect(first.factors).toEqual([
      { factor: "disease", score: 40, evidenceRefs: ["disease"] },
      { factor: "subtype", score: 0, evidenceRefs: [] },
      { factor: "biomarker", score: 12, evidenceRefs: ["biomarker"] },
      { factor: "mutation", score: 18, evidenceRefs: ["mutation"] },
      { factor: "exact-variant", score: 8, evidenceRefs: ["mutation"] },
      { factor: "stage", score: 3, evidenceRefs: ["stage"] },
      { factor: "therapy-theme", score: 4, evidenceRefs: [] },
      { factor: "status", score: 10, evidenceRefs: [] },
    ]);
  });

  it("retains a below-cutoff basket trial only for verified biomarker overlap", () => {
    const decision = evaluateDiscoveryFit({
      snapshot: {
        ...snapshot,
        evidence: [snapshotEvidence(1)],
      },
      registryVersion: {
        ...registryVersion,
        title: "Biomarker basket study",
        rawDiseaseTerms: ["Advanced solid tumors"],
        criteria: [
          {
            id: "basket-biomarker",
            kind: "inclusion",
            text: "PD-L1 positive",
            logic: "all",
          },
        ],
        interventions: [],
      },
      laneProvenance: ["optional-expansion-1"],
    });

    expect(decision.score).toBe(26);
    expect(decision).toMatchObject({
      outcome: "override-retained",
      basketOverride: true,
      reasons: ["verified-basket-biomarker-overlap"],
    });
  });

  it("excludes records outside the interventional treatment scope before cutoff", () => {
    const decision = evaluateDiscoveryFit({
      snapshot,
      registryVersion: {
        ...registryVersion,
        studyType: "OBSERVATIONAL",
      },
      laneProvenance: ["broad-disease-1"],
    });

    expect(decision.score).toBe(0);
    expect(decision).toMatchObject({
      outcome: "scope-excluded",
      basketOverride: false,
      reasons: ["study-type-out-of-scope"],
    });
  });

  it("uses versioned curated disease aliases without source-specific casing", () => {
    const diseaseEvidence = snapshotEvidence(0);
    const decision = evaluateDiscoveryFit({
      snapshot: {
        ...snapshot,
        evidence: [
          {
            ...diseaseEvidence,
            value: "BILE DUCT MALIGNANT NEOPLASM",
          },
        ],
      },
      registryVersion: {
        ...registryVersion,
        title: "Cholangiocarcinoma study",
        rawDiseaseTerms: ["Cholangiocarcinoma"],
        criteria: [],
        interventions: [],
      },
      laneProvenance: ["broad-disease-2"],
    });

    expect(decision.factors[0]).toEqual({
      factor: "disease",
      score: 40,
      evidenceRefs: ["disease"],
    });
    expect(decision.score).toBe(50);
    expect(decision.outcome).toBe("retained");
  });

  it("normalizes terminal source statuses and defers the record", () => {
    const decision = evaluateDiscoveryFit({
      snapshot: { ...snapshot, evidence: [snapshotEvidence(0)] },
      registryVersion: {
        ...registryVersion,
        title: "Lung cancer study",
        recruitmentStatus: "TERMINATED",
        criteria: [],
        interventions: [],
      },
      laneProvenance: ["broad-disease-1"],
    });

    expect(decision.factors.at(-1)).toEqual({
      factor: "status",
      score: -1,
      evidenceRefs: [],
    });
    expect(decision).toMatchObject({
      score: 39,
      outcome: "deferred",
      reasons: ["discovery-fit-cutoff-not-met"],
    });
  });

  it("accounts for every deduplicated record before criterion assessment", () => {
    const retained = registryVersion;
    const deferred = {
      ...registryVersion,
      id: "registry-version-deferred",
      sourceRecordId: "NCT00000002",
      title: "Unrelated study",
      rawDiseaseTerms: ["Non-small cell lung cancer"],
      criteria: [],
      interventions: [],
      recruitmentStatus: "COMPLETED",
    };
    const excluded = {
      ...registryVersion,
      id: "registry-version-excluded",
      sourceRecordId: "NCT00000003",
      studyType: "OBSERVATIONAL",
    };

    const result = applyDiscoveryFitPolicy({
      snapshot,
      registryVersions: [retained, deferred, excluded],
      laneProvenanceByRegistryVersion: {
        [retained.id]: ["broad-disease-1"],
        [deferred.id]: ["broad-disease-1", "subtype-1"],
        [excluded.id]: ["broad-disease-1"],
      },
    });

    expect(
      result.registryVersions.map((version) => version.sourceRecordId),
    ).toEqual(["NCT00000001"]);
    expect(result.decisions.map((decision) => decision.outcome)).toEqual([
      "retained",
      "deferred",
      "scope-excluded",
    ]);
    expect(result.coverage).toEqual({
      discovered: 3,
      scopeExcluded: 1,
      assessed: 2,
      deferred: 1,
      overrideRetained: 0,
    });
  });

  it("caps repeated factors and rejects unverified basket overrides", () => {
    const biomarker = snapshotEvidence(1);
    const repeated = evaluateDiscoveryFit({
      snapshot: {
        ...snapshot,
        evidence: [
          ...snapshot.evidence,
          { ...biomarker, id: "biomarker-2", value: "PD-1 positive" },
          {
            ...snapshotEvidence(2),
            id: "mutation-2",
            value: "EGFR L858R",
          },
        ],
      },
      registryVersion: {
        ...registryVersion,
        title: "PD-L1 PD-1 KRAS G12C EGFR L858R targeted immunotherapy",
      },
      laneProvenance: [],
    });
    expect(
      Object.fromEntries(
        repeated.factors.map((item) => [item.factor, item.score]),
      ),
    ).toMatchObject({
      biomarker: 12,
      mutation: 18,
      "exact-variant": 8,
      "therapy-theme": 4,
    });

    const unverifiedBasket = evaluateDiscoveryFit({
      snapshot: {
        ...snapshot,
        evidence: [
          {
            ...biomarker,
            verification: "patient-reported",
          },
        ],
      },
      registryVersion: {
        ...registryVersion,
        title: "Advanced solid tumors",
        rawDiseaseTerms: ["Advanced solid tumors"],
        criteria: [
          {
            id: "unverified-biomarker",
            kind: "inclusion",
            text: "PD-L1 positive",
            logic: "all",
          },
        ],
        interventions: [],
      },
      laneProvenance: [],
    });
    expect(unverifiedBasket).toMatchObject({
      outcome: "deferred",
      basketOverride: false,
    });
  });

  it("ignores geography, preferences, and protected-attribute evidence", () => {
    const baseline = evaluateDiscoveryFit({
      snapshot,
      registryVersion,
      laneProvenance: [],
    });
    const withExcludedInputs = evaluateDiscoveryFit({
      snapshot: {
        ...snapshot,
        evidence: [
          ...snapshot.evidence,
          {
            ...snapshotEvidence(0),
            id: "protected-sex",
            kind: "sex",
            value: "female",
          },
        ],
        preferences: {
          travelOrigin: {
            latitude: 47.61,
            longitude: -122.33,
            precision: "city",
          },
          maxTravelKm: 5,
          phases: ["PHASE4"],
          recordedAt: "2026-08-22T00:00:00.000Z",
          source: "patient",
        },
      },
      registryVersion,
      laneProvenance: [],
    });

    expect(withExcludedInputs).toEqual(baseline);
  });
});
