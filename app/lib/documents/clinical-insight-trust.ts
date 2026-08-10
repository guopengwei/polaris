export const CLINICAL_INSIGHT_VERIFICATION_POLICY_VERSION = 1 as const;

export type ClinicalInsightVerificationFields = {
  reviewedAt: Date | string | number | null;
  reviewedBy: string | null;
  reviewerRole: string | null;
  reviewerIsProfessional: boolean | null;
  insightMetadata: string | null;
};

/**
 * The only document insight state that may enter patient-facing clinical
 * reasoning. Verification is deliberately fact-by-fact and limited to
 * licensed clinical reviewer roles.
 */
export function isClinicianVerifiedSourceFact(
  insight: ClinicalInsightVerificationFields,
): boolean {
  let verification: unknown;
  try {
    const metadata = JSON.parse(insight.insightMetadata ?? "{}") as {
      clinicalVerification?: unknown;
    };
    verification = metadata.clinicalVerification;
  } catch {
    return false;
  }

  const hasFactByFactVerification =
    typeof verification === "object" &&
    verification !== null &&
    "status" in verification &&
    verification.status === "clinician_verified" &&
    "scope" in verification &&
    verification.scope === "source_fact_by_fact" &&
    "version" in verification &&
    verification.version === CLINICAL_INSIGHT_VERIFICATION_POLICY_VERSION;

  return Boolean(
    hasFactByFactVerification &&
      insight.reviewedAt &&
      insight.reviewedBy &&
      insight.reviewerIsProfessional &&
      (insight.reviewerRole === "caregiver_family_doctor" ||
        insight.reviewerRole === "caregiver_oncologist"),
  );
}
