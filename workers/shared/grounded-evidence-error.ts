export const GROUNDED_EVIDENCE_FAILURE_CODES = [
  "provider_request_failed",
  "search_not_executed",
  "grounding_metadata_missing",
  "citation_mapping_failed",
  "grounded_output_invalid",
  "structured_transform_failed",
] as const;

export type GroundedEvidenceFailureCode =
  (typeof GROUNDED_EVIDENCE_FAILURE_CODES)[number];

export class GroundedEvidenceError extends Error {
  readonly code: GroundedEvidenceFailureCode;

  constructor(code: GroundedEvidenceFailureCode, cause?: unknown) {
    super("Grounded evidence processing failed.", { cause });
    this.name = "GroundedEvidenceError";
    this.code = code;
  }

  toJSON() {
    return { name: this.name, code: this.code, message: this.message };
  }
}
