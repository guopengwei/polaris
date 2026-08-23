import type {
  TrialCandidateAssessmentRuntime,
  TrialCandidateAssessmentSystemGenerationInput,
} from "~/lib/services/trial-candidate-assessment-request.server";
import { resolveTrialCandidateAssessmentStagingVersion } from "~/lib/trial-candidate-assessment";

type PublicationInput = {
  jobId: string;
  patientId: string;
  snapshotId?: string;
  createdAt: Date;
  runtime: TrialCandidateAssessmentRuntime;
};

type PublicationDependencies = {
  exists: (assessmentId: string, patientId: string) => Promise<boolean>;
  generateAndAssess: (
    input: TrialCandidateAssessmentSystemGenerationInput,
  ) => Promise<void>;
};

export async function publishCurrentAssessmentAfterTrialMatching(
  input: PublicationInput,
  dependencies: PublicationDependencies,
): Promise<{
  status: "disabled" | "already-published" | "published";
  assessmentId: string;
}> {
  const stagingVersion = resolveTrialCandidateAssessmentStagingVersion({
    environment: input.runtime.environment,
    v2Flag: input.runtime.v2Flag,
    v3Flag: input.runtime.v3Flag,
    v4Flag: input.runtime.v4Flag,
    v5Flag: input.runtime.v5Flag,
  });
  const assessmentId =
    stagingVersion === 4
      ? `trial-matching:${input.jobId}:assessment-v4-eligibility`
      : `trial-matching:${input.jobId}:assessment-v${stagingVersion}`;
  if (
    input.runtime.environment !== "staging" ||
    (stagingVersion !== 4 && stagingVersion !== 5)
  ) {
    return { status: "disabled", assessmentId };
  }
  if (!input.snapshotId) {
    throw new Error("current-trial-assessment-snapshot-required");
  }
  if (await dependencies.exists(assessmentId, input.patientId)) {
    return { status: "already-published", assessmentId };
  }
  await dependencies.generateAndAssess({
    assessmentId,
    patientId: input.patientId,
    expectedSnapshotId: input.snapshotId,
    createdAt: input.createdAt,
    runtime: input.runtime,
  });
  return { status: "published", assessmentId };
}
