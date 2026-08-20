import { data } from "react-router";

import { getMergedDictionary } from "./dictionaries.sync.server";
import { resolveRequestLanguage } from "./server";

const trialAssessmentErrorKeys = {
  patient_identifier_required: "patientIdentifierRequired",
  assessment_identifier_required: "assessmentIdentifierRequired",
  method_not_allowed: "methodNotAllowed",
  application_json_required: "applicationJsonRequired",
  invalid_assessment_generation_input: "invalidGenerationInput",
  assessment_already_exists: "assessmentAlreadyExists",
  clinician_authorization_required: "clinicianAuthorizationRequired",
  disposition_reason_idempotency_required: "dispositionFieldsRequired",
  valid_correction_payload_required: "validCorrectionRequired",
} as const;

export type TrialAssessmentApiErrorCode = keyof typeof trialAssessmentErrorKeys;

export async function trialAssessmentApiError(
  request: Request,
  code: TrialAssessmentApiErrorCode,
  status: number,
) {
  const resolution = await resolveRequestLanguage(request);
  const copy = getMergedDictionary(resolution.effectiveLanguage).common
    .trialAssessmentApiErrors;
  const message = copy[trialAssessmentErrorKeys[code]];
  return data({ error: message, code, message }, { status });
}
