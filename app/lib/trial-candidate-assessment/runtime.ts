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
