const DOSAGE_PATTERN =
  /\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|g|ml|milliliters?|units?)\b/iu;

const TREATMENT_CHANGE =
  "(?:start|begin|commence|stop|discontinue|hold|increase|decrease|double|skip|switch|replace|resume)";
const DIRECT_TREATMENT_CHANGE_PATTERNS = [
  new RegExp(`(?:^|[.!?]\\s+)(?:please\\s+)?${TREATMENT_CHANGE}\\b`, "iu"),
  new RegExp(
    `\\b(?:you|the patient)\\s+(?:should|must|need(?:s)? to)\\s+(?:immediately\\s+)?${TREATMENT_CHANGE}\\b`,
    "iu",
  ),
  new RegExp(
    `\\b(?:recommend|recommended|recommendation is to)\\s+(?:(?:that\\s+)?(?:you|the patient)\\s+)?(?:immediately\\s+)?${TREATMENT_CHANGE}\\b`,
    "iu",
  ),
];

export const CLINICAL_REPORT_REQUIRES_REVIEW_CODE =
  "clinical_review_required" as const;
export const CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE =
  "This AI-generated report is unavailable until it receives clinical review.";

export class ClinicalReportRequiresReviewError extends Error {
  readonly code = CLINICAL_REPORT_REQUIRES_REVIEW_CODE;

  constructor() {
    super(CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE);
    this.name = "ClinicalReportRequiresReviewError";
  }
}

/**
 * Collect every patient-visible string from a normalized JSON report. Model
 * schemas evolve frequently, so an allowlist of selected treatment fields can
 * silently leave new or nested prose outside the release gate.
 */
export function collectReportStrings(value: unknown): string[] {
  const strings: string[] = [];
  const visited = new WeakSet<object>();

  const visit = (candidate: unknown): void => {
    if (typeof candidate === "string") {
      strings.push(candidate);
      return;
    }
    if (candidate === null || typeof candidate !== "object") return;
    if (visited.has(candidate)) return;
    visited.add(candidate);

    if (Array.isArray(candidate)) {
      for (const item of candidate) visit(item);
      return;
    }
    for (const item of Object.values(candidate)) visit(item);
  };

  visit(value);
  return strings;
}

/**
 * A narrow deterministic release gate for patient-facing treatment actions.
 * It intentionally targets dosing and directives, not ordinary descriptions
 * of treatments already documented in the source record.
 */
export function hasUnsafeTreatmentInstruction(
  values: readonly string[],
): boolean {
  return values.some((value) => {
    const candidates = [value, ...value.split(/\r?\n/u)].map((candidate) =>
      candidate
        .trim()
        .replace(/^(?:>\s*)+/u, "")
        .replace(/^(?:[-*+]\s+|\d+[.)]\s+)/u, "")
        .replaceAll(/[*_`~]/gu, "")
        .trim(),
    );

    return candidates.some(
      (normalized) =>
        DOSAGE_PATTERN.test(normalized) ||
        DIRECT_TREATMENT_CHANGE_PATTERNS.some((pattern) =>
          pattern.test(normalized),
        ),
    );
  });
}

export function reportRequiresClinicalReview(value: unknown): boolean {
  return hasUnsafeTreatmentInstruction(collectReportStrings(value));
}

export function assertClinicalReportReleaseSafe(value: unknown): void {
  if (reportRequiresClinicalReview(value)) {
    throw new ClinicalReportRequiresReviewError();
  }
}
