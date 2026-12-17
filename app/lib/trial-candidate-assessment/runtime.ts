import {
  TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT,
} from "./contracts";
import type { ReleaseState } from "./governance";

export interface AssessmentBoundaryAccessInput {
  environment: string;
  releaseState: ReleaseState;
  actorRole: string;
  patientInLimitedCohort: boolean;
  releaseEvidenceVerified: boolean;
  ownerActivationApproved?: boolean;
  releaseAuthorization?: { allowed: boolean; reasons: string[] };
}

export function resolveAssessmentBoundaryAccess(
  input: AssessmentBoundaryAccessInput,
): boolean {
  if (input.environment !== "production") {
    return input.ownerActivationApproved || input.actorRole === "admin";
  }
  if (
    input.releaseState === "active" &&
    input.releaseEvidenceVerified &&
    input.ownerActivationApproved
  ) {
    return true;
  }
  if (
    !input.releaseEvidenceVerified ||
    !input.releaseAuthorization?.allowed ||
    input.releaseAuthorization.reasons.length > 0
  ) {
    return false;
  }
  if (input.releaseState === "active") return true;
  if (input.releaseState === "limited") {
    return input.patientInLimitedCohort || input.actorRole === "admin";
  }
  if (input.releaseState === "shadow") return input.actorRole === "admin";
  return false;
}

export function resolveRawAssessmentBoundaryAccess(
  input: AssessmentBoundaryAccessInput,
): boolean {
  return input.actorRole === "admin" && resolveAssessmentBoundaryAccess(input);
}

/**
 * Creation is an internal qualification boundary. It never grants serving or
 * ranking influence and remains restricted to administrators outside active
 * production use.
 */
export function resolveAssessmentGenerationBoundaryAccess(input: {
  environment: string;
  releaseState: ReleaseState;
  actorRole: string;
  ownerActivationApproved?: boolean;
}): boolean {
  const clinician =
    input.actorRole === "admin" || input.actorRole === "caregiver_oncologist";
  return (
    clinician &&
    (input.environment !== "production" ||
      input.releaseState === "shadow" ||
      (input.releaseState === "active" &&
        input.ownerActivationApproved === true))
  );
}

export function parseAssessmentReleaseState(value: unknown): ReleaseState {
  switch (value) {
    case "shadow":
    case "limited":
    case "active":
    case "suspended":
    case "rolled-back":
      return value;
    default:
      return "disabled";
  }
}

export function isTrialCandidateAssessmentV2StagingEnabled(input: {
  environment: string | undefined;
  flag: string | undefined;
}): boolean {
  return input.environment === "staging" && input.flag === "true";
}

export function assessmentContractForVersion(version: 1 | 2 | 3 | 4 | 5) {
  return {
    1: TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
    2: TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
    3: TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT,
    4: TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
    5: TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT,
  }[version];
}

export function resolveTrialCandidateAssessmentStagingVersion(input: {
  environment: string | undefined;
  v2Flag: string | undefined;
  v3Flag: string | undefined;
  v4Flag?: string | undefined;
  v5Flag?: string | undefined;
}): 1 | 2 | 3 | 4 | 5 {
  if (
    [input.v2Flag, input.v3Flag, input.v4Flag, input.v5Flag].filter(
      (flag) => flag === "true",
    ).length > 1
  ) {
    throw new Error("trial-candidate-assessment-staging-flags-conflict");
  }
  const v2 = input.environment === "staging" && input.v2Flag === "true";
  const v3 = input.environment === "staging" && input.v3Flag === "true";
  const v4 = input.environment === "staging" && input.v4Flag === "true";
  const v5 = input.environment === "staging" && input.v5Flag === "true";
  return v5 ? 5 : v4 ? 4 : v3 ? 3 : v2 ? 2 : 1;
}
