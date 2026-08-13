import { getRuntimeEnv } from "@workers/shared/bindings";

import { db } from "~/lib/database/db.server";
import {
  type AssessmentAudience,
  type AssessmentPresentation,
  buildPresentation,
  getTrialCandidateAssessment,
  parseAssessmentReleaseState,
  resolveAssessmentBoundaryAccess,
} from "~/lib/trial-candidate-assessment";

export async function loadTrialCandidateAssessmentPresentation(input: {
  assessmentId: string;
  patientId: string;
  actorRole: string;
  audience: AssessmentAudience;
  canViewSensitiveEvidence: boolean;
  canAppendDisposition: boolean;
  patientInLimitedCohort?: boolean;
}): Promise<AssessmentPresentation | null> {
  const env = getRuntimeEnv() as Env & Record<string, string | undefined>;
  const enabled = resolveAssessmentBoundaryAccess({
    environment: env.ENVIRONMENT ?? "production",
    releaseState: parseAssessmentReleaseState(
      env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_STATE,
    ),
    actorRole: input.actorRole,
    patientInLimitedCohort: input.patientInLimitedCohort ?? false,
    releaseEvidenceVerified:
      env.TRIAL_CANDIDATE_ASSESSMENT_RELEASE_EVIDENCE_VERIFIED === "true",
  });
  const assessment = await getTrialCandidateAssessment(db, {
    assessmentId: input.assessmentId,
    patientId: input.patientId,
    enabled,
  });
  if (!assessment) return null;
  return buildPresentation(assessment, {
    audience: input.audience,
    patientId: input.patientId,
    canViewSensitiveEvidence: input.canViewSensitiveEvidence,
    canAppendDisposition: input.canAppendDisposition,
  });
}
