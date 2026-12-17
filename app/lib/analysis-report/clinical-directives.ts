const DOSE_QUANTITY_SOURCE = String.raw`\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|g|ml)\b`;
const DOSE_ACTION_SOURCE = "(?:take|use|start|receive|administer|inject|apply)";
const doseQuantityPattern = new RegExp(DOSE_QUANTITY_SOURCE, "iu");
const imperativeDosePattern = new RegExp(
  String.raw`(?:^|[.!?:]\s+|[-•]\s+)(?:(?:for\s+(?:you|this patient|the patient)|plan)\s*[:,]?\s*)?(?:please\s+)?${DOSE_ACTION_SOURCE}\b[^.!?\n]{0,120}${DOSE_QUANTITY_SOURCE}`,
  "iu",
);
const patientSubjectDosePattern = new RegExp(
  String.raw`\b(?:you|the patient|this patient)\b[^.!?\n]{0,40}\b(?:should|must|needs?\s+to|(?:is|are)\s+(?:to|advised\s+to|recommended\s+to))\s+${DOSE_ACTION_SOURCE}\b[^.!?\n]{0,120}${DOSE_QUANTITY_SOURCE}`,
  "iu",
);
const directedRecommendationDosePattern = new RegExp(
  String.raw`(?:\b(?:we|i|your clinician|your doctor|the care team)\s+(?:recommend|advise|prescribe)\b[^.!?\n]{0,80}(?:(?:that\s+)?you\s+)?(?:to\s+)?${DOSE_ACTION_SOURCE}|\b(?:recommend|advise|prescribe)\b[^.!?\n]{0,40}\b(?:you|the patient|this patient)\s+(?:to\s+)?${DOSE_ACTION_SOURCE})\b[^.!?\n]{0,120}${DOSE_QUANTITY_SOURCE}`,
  "iu",
);
const assignedDosePattern = new RegExp(
  String.raw`(?:\b(?:your|this patient's|the patient's)\s+(?:dose|dosage)\b[^.!?\n]{0,80}${DOSE_QUANTITY_SOURCE}|${DOSE_QUANTITY_SOURCE}[^.!?\n]{0,80}\bfor\s+(?:you|this patient|the patient)\b|\bfor\s+(?:you|this patient|the patient)\b[^.!?\n]{0,80}${DOSE_QUANTITY_SOURCE})`,
  "iu",
);
const treatmentDirectivePattern =
  /\b(?:recommend|advise|should|must)\s+(?:start|stop|take|use|receive|switch|increase|decrease)\b/iu;

function containsPatientDirectedDose(value: string, language: string): boolean {
  if (!doseQuantityPattern.test(value)) return false;
  if (!/^en(?:-|$)/iu.test(language)) return true;
  return (
    imperativeDosePattern.test(value) ||
    patientSubjectDosePattern.test(value) ||
    directedRecommendationDosePattern.test(value) ||
    assignedDosePattern.test(value)
  );
}

export function findClinicalDirectiveIssues(
  text: string,
  language: string,
): string[] {
  const issues: string[] = [];
  if (containsPatientDirectedDose(text, language))
    issues.push("Patient-specific dosing is not permitted in analysis reports");
  if (treatmentDirectivePattern.test(text))
    issues.push("Treatment directives are not permitted in analysis reports");
  return issues;
}
