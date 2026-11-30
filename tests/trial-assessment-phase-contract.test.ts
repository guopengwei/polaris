import { describe, expect, it } from "vitest";
import {
  assessEligibilityBatch,
  type EligibilityAssessmentTask,
} from "~/lib/trial-candidate-assessment";

describe("candidate eligibility application boundary", () => {
  const task = {
    baseAssessmentId: "assessment-1",
    candidateId: "candidate-1",
    registryVersionId: "registry-1",
    registryDigest: `sha256:${"a".repeat(64)}`,
    patientManifestDigest: `sha256:${"b".repeat(64)}`,
    criteria: [
      {
        id: "criterion-1",
        text: "Confirmed lung cancer",
        kind: "inclusion",
        logic: "all",
        assessmentScope: "assessed",
      },
    ],
    patientEvidence: [
      {
        id: "evidence-1",
        kind: "diagnosis",
        value: "Lung cancer",
        verification: "unverified",
        observedAt: "2026-08-23T00:00:00.000Z",
        precision: "exact",
        provenance: "document:1",
        contradiction: "none",
        permittedUse: "eligibility-drafting",
        sourceId: "document-1",
        sourceDigest: `sha256:${"c".repeat(64)}`,
      },
    ],
  } satisfies EligibilityAssessmentTask;

  it.each([
    ["evidence-1", "met"],
    ["unknown-reference", "unknown"],
  ])("validates the supplied evidence reference %s", async (ref, state) => {
    const result = await assessEligibilityBatch({
      batch: {
        id: "batch-1",
        baseAssessmentId: task.baseAssessmentId,
        sequence: 0,
        tasks: [task],
      },
      modelVersion: "fixture",
      promptVersion: "eligibility-prompt/1",
      executor: async () => ({
        [task.candidateId]: {
          outputs: [
            {
              criterionId: "criterion-1",
              state: "met",
              patientEvidenceRefs: [ref],
              registryEvidenceRef: "registry-1#criterion-1",
              rationale: "The governed diagnosis supports the criterion.",
            },
          ],
        },
      }),
    });
    expect(result.candidates[0]?.findings).toMatchObject([
      { criterionId: "criterion-1", state },
    ]);
    expect(
      result.candidates[0]?.findings[0]?.patientEvidenceRefs,
    ).not.toContain("unknown-reference");
  });
});
