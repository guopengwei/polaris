import { describe, expect, it } from "vitest";

import {
  assessEligibilityBatch,
  buildPresentation,
  finalizeEligibilityAssessment,
  planEligibilityAssessmentBatches,
  type RegistryVersion,
  resolveTrialCandidateAssessmentStagingVersion,
  runTrialCandidateAssessment,
  type TrialAssessmentJobInput,
} from "~/lib/trial-candidate-assessment";

const createdAt = "2026-08-23T00:00:00.000Z";

function registry(
  id: string,
  kind: "inclusion" | "exclusion" = "inclusion",
): RegistryVersion {
  return {
    id,
    source: "ClinicalTrials.gov",
    sourceRecordId: `NCT${id.replace(/\D/g, "").padStart(8, "0").slice(-8)}`,
    title: `Study ${id}`,
    briefSummary: `Study intent for ${id}`,
    sponsor: `Sponsor ${id}`,
    payloadDigest: `sha256:${id.padEnd(64, "a").slice(0, 64)}`,
    retrievedAt: createdAt,
    freshness: "current",
    primaryPurpose: "TREATMENT",
    rawDiseaseTerms: ["Cholangiocarcinoma"],
    diseaseAnnotations: [],
    phases: ["PHASE2"],
    interventions: [
      {
        sourceName: `Drug ${id}`,
        type: "DRUG",
        modalities: ["drug"],
        mechanisms: [],
        targets: [],
        combination: false,
        provenance: `${id}#intervention`,
      },
    ],
    sites: [],
    criteria: [
      {
        id: `${id}:criterion`,
        kind,
        text: `Exact criterion ${id}`,
        sourceText: `- Exact criterion ${id}`,
        logic: "all",
      },
    ],
  };
}

function input(
  versions: RegistryVersion[],
  modelAssessment?: TrialAssessmentJobInput["modelAssessment"],
): TrialAssessmentJobInput {
  return {
    assessmentId: "assessment-v4",
    createdAt,
    contractVersion: "trial-candidate-assessment/4",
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
    snapshot: {
      id: "snapshot-v4",
      patientId: "patient-v4",
      createdAt,
      evidence: [
        {
          id: "diagnosis-v4",
          kind: "diagnosis",
          value: "Cholangiocarcinoma",
          verification: "unverified",
          observedAt: createdAt,
          precision: "unknown",
          provenance: "profile:patient-v4",
          contradiction: "none",
          permittedUse: "eligibility-drafting",
          sourceId: "profile:patient-v4",
          sourceDigest: `sha256:${"d".repeat(64)}`,
        },
      ],
      metadata: {
        schemaVersion: 4,
        manifestPolicyVersion: "patient-evidence-manifest/3",
        manifestDigest: `sha256:${"e".repeat(64)}`,
        sources: [
          {
            id: "profile:patient-v4",
            digest: `sha256:${"d".repeat(64)}`,
          },
        ],
      },
    },
    sources: [
      {
        source: "ClinicalTrials.gov",
        status: "complete",
        queries: ["condition"],
        pagesFetched: 1,
        recordsSeen: versions.length,
        retainedRecords: versions.length,
        retries: 0,
        limits: [],
        failures: [],
        startedAt: createdAt,
        completedAt: createdAt,
      },
    ],
    registryVersions: versions,
    modelAssessment,
  };
}

function output(
  version: RegistryVersion,
  state: "met" | "not_met" | "unknown",
) {
  const criterion = version.criteria[0];
  if (!criterion) throw new Error("criterion fixture required");
  return {
    criterionId: criterion.id,
    state,
    patientEvidenceRefs: state === "unknown" ? [] : ["diagnosis-v4"],
    registryEvidenceRef: `${version.id}#${criterion.id}`,
    rationale: `Governed evidence was compared with ${criterion.id}`,
  };
}

describe("trial-candidate-assessment/4 eligibility assessment", () => {
  it("keeps all staging contract flags mutually exclusive", () => {
    expect(
      resolveTrialCandidateAssessmentStagingVersion({
        environment: "staging",
        v2Flag: "false",
        v3Flag: "false",
        v4Flag: "true",
      }),
    ).toBe(4);
    expect(() =>
      resolveTrialCandidateAssessmentStagingVersion({
        environment: "staging",
        v2Flag: "false",
        v3Flag: "true",
        v4Flag: "true",
      }),
    ).toThrow("trial-candidate-assessment-staging-flags-conflict");
  });

  it("never lets an automatic exclusion alter ranking or Verified Conflicts", () => {
    const version = registry("1", "exclusion");
    const baseline = runTrialCandidateAssessment(input([version]));
    const automatic = runTrialCandidateAssessment(
      input([version], {
        modelVersion: "model-v4",
        promptVersion: "prompt-v4",
        outputsByRegistryVersion: { [version.id]: [output(version, "met")] },
      }),
    );

    expect(automatic.candidates[0]?.criterionFindings[0]).toMatchObject({
      state: "met",
      reviewState: "automatic-unconfirmed",
    });
    expect(automatic.candidates[0]?.reviewTier).toBe(
      baseline.candidates[0]?.reviewTier,
    );
    expect(automatic.candidates[0]?.orderingFactors).toEqual(
      baseline.candidates[0]?.orderingFactors,
    );
    expect(automatic.candidates[0]?.verifiedConflicts).toEqual([]);
  });

  it("allows only clinician-confirmed model findings to affect a later ranking", () => {
    const version = registry("2", "exclusion");
    const assessment = runTrialCandidateAssessment(
      input([version], {
        modelVersion: "model-v4",
        promptVersion: "prompt-v4",
        outputsByRegistryVersion: {
          [version.id]: [
            {
              ...output(version, "met"),
              reviewState: "clinician-confirmed",
            },
          ],
        },
      }),
    );
    expect(assessment.candidates[0]?.reviewTier).toBe(
      "lower-priority-or-conflicts",
    );
    expect(assessment.candidates[0]?.verifiedConflicts).toEqual([]);
  });

  it("batches the portfolio and first ten, validates exact coverage, and abstains", async () => {
    const versions = Array.from({ length: 12 }, (_, index) =>
      registry(String(index + 1)),
    );
    const assessment = runTrialCandidateAssessment(input(versions));
    assessment.portfolio = [
      assessment.candidates[11] as (typeof assessment.candidates)[number],
    ];
    const batches = planEligibilityAssessmentBatches({
      assessment,
      batchSize: 3,
    });
    expect(batches.flatMap((batch) => batch.tasks)).toHaveLength(11);
    expect(batches.every((batch) => batch.tasks.length <= 3)).toBe(true);

    const first = batches[0];
    if (!first) throw new Error("batch fixture required");
    const result = await assessEligibilityBatch({
      batch: first,
      modelVersion: "model-v4",
      promptVersion: "prompt-v4",
      executor: async ({ tasks }) =>
        Object.fromEntries(
          tasks.map((task, index) => [
            task.candidateId,
            {
              outputs:
                index === 0
                  ? []
                  : [output(versions[index] as RegistryVersion, "met")],
            },
          ]),
        ),
    });
    expect(result.status).toBe("partial");
    expect(result.candidates[0]).toMatchObject({
      status: "partial",
      findings: [{ state: "unknown", reviewState: "automatic-unconfirmed" }],
    });
  });

  it("publishes a digest-bound successor and exposes only safe patient summaries", async () => {
    const version = registry("9");
    const base = runTrialCandidateAssessment(input([version]));
    const batch = planEligibilityAssessmentBatches({ assessment: base })[0];
    if (!batch) throw new Error("batch fixture required");
    const result = await assessEligibilityBatch({
      batch,
      modelVersion: "model-v4",
      promptVersion: "prompt-v4",
      executor: async ({ tasks }) => ({
        [tasks[0]?.candidateId ?? "missing"]: {
          outputs: [output(version, "met")],
        },
      }),
    });
    const successor = finalizeEligibilityAssessment({
      baseAssessment: base,
      batches: [result],
      successorId: "assessment-v4-successor",
      createdAt: "2026-08-23T01:00:00.000Z",
    });
    expect(successor.supersedesAssessmentId).toBe(base.id);
    expect(successor.candidates[0]?.eligibilityAssessment).toMatchObject({
      status: "complete",
      automaticSupportedCount: 1,
    });

    const patient = buildPresentation(successor, {
      audience: "patient",
      patientId: successor.patientId,
      canViewSensitiveEvidence: false,
      canAppendDisposition: false,
    });
    const serialized = JSON.stringify(patient);
    expect(patient.candidatePage.items[0]).toMatchObject({
      summaryOnly: true,
      reviewTier: null,
      criterionFindings: [],
      orderingFactors: [],
      patientSummary: {
        intervention: "Drug 9",
        supportedCount: 1,
      },
    });
    expect(serialized).not.toContain("Exact criterion 9");
    expect(serialized).not.toContain("diagnosis-v4");
    expect(serialized).not.toContain("#intervention");
  });
});
