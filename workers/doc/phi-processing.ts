export type PhiAiProcessingEnv = {
  PHI_AI_PROCESSING_APPROVED?: string;
};

/**
 * Raw medical records must not be sent to an external AI processor until the
 * deployment owner has completed the provider, BAA, residency, retention, and
 * patient-consent controls represented by this explicit capability flag.
 */
export function isPhiAiProcessingApproved(env: PhiAiProcessingEnv): boolean {
  return env.PHI_AI_PROCESSING_APPROVED?.trim().toLowerCase() === "true";
}

export const PHI_AI_PROCESSING_BLOCKED_DETAIL =
  "Automated extraction is disabled until external PHI processing is explicitly approved. The original document remains available for authorized manual review.";
