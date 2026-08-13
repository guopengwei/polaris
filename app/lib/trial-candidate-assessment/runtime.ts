import type { ReleaseState } from "./governance";

export interface AssessmentBoundaryAccessInput {
  environment: string;
  releaseState: ReleaseState;
  actorRole: string;
  patientInLimitedCohort: boolean;
  releaseEvidenceVerified: boolean;
}

export function resolveAssessmentBoundaryAccess(
  input: AssessmentBoundaryAccessInput,
): boolean {
  if (input.environment !== "production") {
    return input.actorRole === "admin";
  }
  if (!input.releaseEvidenceVerified) return false;
  if (input.releaseState === "active") return true;
  if (input.releaseState === "limited") {
    return input.patientInLimitedCohort || input.actorRole === "admin";
  }
  if (input.releaseState === "shadow") return input.actorRole === "admin";
  return false;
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
