import { isAdminRole, isPatientRole } from "~/lib/constants/roles";

import type { AssessmentAudience, PresentationAccess } from "./contracts";

export function resolveAssessmentPresentationPermissions(input: {
  role: unknown;
  patientId: string;
  canResolveReview?: boolean;
}): PresentationAccess {
  const clinician =
    input.role === "caregiver_oncologist" || isAdminRole(input.role);
  const audience: AssessmentAudience = isPatientRole(input.role)
    ? "patient"
    : clinician
      ? "clinician"
      : "support";
  return {
    audience,
    patientId: input.patientId,
    canViewSensitiveEvidence: true,
    canAppendDisposition: input.canResolveReview ?? clinician,
  };
}
