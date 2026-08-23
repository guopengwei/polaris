import { describe, expect, it } from "vitest";
import { parseClinicalTrialsGovCriteria } from "~/lib/services/clinical-trials-gov-candidate-source.server";
import {
  applyDiscoveryFitPolicyV2,
  classifyOncologyStudyScope,
  type PatientSnapshot,
  type RegistryVersion,
  resolveTrialCandidateAssessmentStagingVersion,
  runTrialCandidateAssessment,
} from "~/lib/trial-candidate-assessment";

const snapshot: PatientSnapshot = {
  id: "snapshot-v3",
  patientId: "patient-v3",
  createdAt: "2026-08-22T00:00:00.000Z",
  evidence: [
    {
      id: "disease-v3",
      kind: "disease",
      value: "Cholangiocarcinoma",
      verification: "unverified",
      observedAt: "2026-08-20T00:00:00.000Z",
      precision: "unknown",
      provenance: "profile:patient-v3",
      contradiction: "none",
      permittedUse: "trial-screening",
    },
  ],
};

function version(input: {
  id: string;
  nctId: string;
  title: string;
  interventionType: string;
  interventionName: string;
  criteriaCount?: number;
}): RegistryVersion {
  return {
    id: input.id,
    source: "ClinicalTrials.gov",
    sourceRecordId: input.nctId,
    title: input.title,
    payloadDigest: `sha256:${input.id.slice(-1).padStart(64, "a")}`,
    retrievedAt: "2026-08-22T00:00:00.000Z",
    sourceUpdatedAt: "2026-08-20",
    freshness: "current",
    recruitmentStatus: "RECRUITING",
    studyType: "INTERVENTIONAL",
    primaryPurpose: "TREATMENT",
    rawDiseaseTerms: ["Cholangiocarcinoma"],
    diseaseAnnotations: [],
    phases: ["PHASE2"],
    interventions: [
      {
        sourceName: input.interventionName,
        type: input.interventionType,
        modalities: [input.interventionType],
        mechanisms: [],
        targets: [],
        combination: false,
        provenance: `${input.nctId}#interventions`,
      },
    ],
    sites: [],
    criteria: Array.from({ length: input.criteriaCount ?? 1 }, (_, index) => ({
      id: `${input.nctId}:criterion:${index + 1}`,
      kind: "inclusion" as const,
      text: `Criterion ${index + 1}`,
      logic: "compound" as const,
    })),
  };
}

describe("trial-candidate-assessment/3 corrected policies", () => {
  it("requires exact mutually exclusive staging flags", () => {
    expect(
      resolveTrialCandidateAssessmentStagingVersion({
        environment: "staging",
        v2Flag: "false",
        v3Flag: "true",
      }),
    ).toBe(3);
    expect(() =>
      resolveTrialCandidateAssessmentStagingVersion({
        environment: "staging",
        v2Flag: "true",
        v3Flag: "true",
      }),
    ).toThrow("trial-candidate-assessment-staging-flags-conflict");
    expect(() =>
      resolveTrialCandidateAssessmentStagingVersion({
        environment: "production",
        v2Flag: "true",
        v3Flag: "true",
      }),
    ).toThrow("trial-candidate-assessment-staging-flags-conflict");
  });
  it("scope-excludes NCT04037007 while retaining treatment studies in the audit ledger and candidates", () => {
    const records = [
      version({
        id: "registry-a",
        nctId: "NCT04037007",
        title: "Efficacy of Fistulotomy for Biliary Cannulation",
        interventionType: "PROCEDURE",
        interventionName: "ERCP fistulotomy and biliary cannulation",
      }),
      version({
        id: "registry-b",
        nctId: "NCT04961788",
        title:
          "Toripalimab Combined With GEMOX for Late-stage Intrahepatic Cholangiocarcinoma",
        interventionType: "DRUG",
        interventionName: "Toripalimab plus GEMOX",
      }),
      version({
        id: "registry-c",
        nctId: "NCT05532059",
        title: "Cancer-directed therapy for advanced cholangiocarcinoma",
        interventionType: "BIOLOGICAL",
        interventionName: "Investigational antitumor therapy",
      }),
    ];
    const result = applyDiscoveryFitPolicyV2({
      snapshot,
      registryVersions: records,
      laneProvenanceByRegistryVersion: {},
    });

    expect(result.decisions).toHaveLength(3);
    expect(
      result.decisions.find(
        (decision) => decision.sourceRecordId === "NCT04037007",
      ),
    ).toMatchObject({
      studyScope: "supportive-or-procedural",
      outcome: "scope-excluded",
      score: 0,
      scopePolicyVersion: "oncology-study-scope/1",
    });
    expect(
      result.registryVersions.map((record) => record.sourceRecordId),
    ).toEqual(["NCT04961788", "NCT05532059"]);
  });

  it.each([
    ["DRUG", "Antitumor chemotherapy", "cancer-directed-treatment"],
    ["PROCEDURE", "Tumor resection", "cancer-directed-treatment"],
    ["DEVICE", "Tumor ablation device", "cancer-directed-treatment"],
    ["DRUG", "Supportive care antiemetic", "supportive-or-procedural"],
    ["PROCEDURE", "Diagnostic biopsy", "diagnostic-or-screening"],
    ["OTHER", "Experimental program", "unclear"],
  ])("classifies %s %s deterministically", (type, name, expected) => {
    expect(
      classifyOncologyStudyScope({
        snapshot,
        registryVersion: version({
          id: `scope-${type}-${expected}`,
          nctId: "NCT00000001",
          title: name,
          interventionType: type,
          interventionName: name,
        }),
      }).classification,
    ).toBe(expected);
  });

  it("preserves exact eligibility text, parses multiline bullets, and keeps elimination criteria audit-only", () => {
    const raw =
      "INCLUSION CRITERIA:\\n\\- 1. Confirmed disease\\n  with measurable tumor\\nExclusion:\\n2) Active infection\\nElimination Criteria:\\n- Anesthesia adverse event";
    const criteria = parseClinicalTrialsGovCriteria({
      nctId: "NCT04037007",
      eligibilityText: raw,
    });

    expect(criteria).toHaveLength(3);
    expect(criteria[0]).toMatchObject({
      kind: "inclusion",
      text: "1. Confirmed disease with measurable tumor",
      groupSourceText: raw,
    });
    expect(criteria[1]).toMatchObject({ kind: "exclusion" });
    expect(criteria[2]).toMatchObject({ assessmentScope: "audit-only" });
    expect(
      criteria.some((criterion) => /criteria$/iu.test(criterion.text)),
    ).toBe(false);
  });

  it("uses private discovery fit before criterion counts and exposes an unknown rate", () => {
    const fourUnknown = version({
      id: "rank-a",
      nctId: "NCT00000004",
      title: "Lower discovery fit",
      interventionType: "DRUG",
      interventionName: "Drug A",
      criteriaCount: 4,
    });
    const sixUnknown = version({
      id: "rank-b",
      nctId: "NCT00000006",
      title: "Higher discovery fit",
      interventionType: "DRUG",
      interventionName: "Drug B",
      criteriaCount: 6,
    });
    const assessment = runTrialCandidateAssessment({
      assessmentId: "assessment-v3-ranking",
      createdAt: "2026-08-22T00:00:00.000Z",
      contractVersion: "trial-candidate-assessment/3",
      policyVersions: {
        conflict: "conflict/1",
        ranking: "ranking/2",
        portfolio: "portfolio/1",
        terminology: "terminology/1",
        discovery: "discovery-fit/2",
        patientEvidence: "patient-evidence-manifest/2",
        studyScope: "oncology-study-scope/1",
        eligibilityParser: "eligibility-parser/2",
      },
      snapshot,
      sources: [],
      registryVersions: [fourUnknown, sixUnknown],
      discoveryFitScoresByRegistryVersion: {
        "rank-a": 45,
        "rank-b": 80,
      },
    });

    expect(
      assessment.candidates.map((candidate) => candidate.registryVersionId),
    ).toEqual(["rank-b", "rank-a"]);
    expect(
      assessment.candidates[0]?.orderingFactors.find(
        (factor) => factor.factor === "unknown-criterion-rate",
      )?.value,
    ).toBe(1);
    expect(JSON.stringify(assessment.candidates)).not.toContain(
      "discovery-fit",
    );
  });
});
