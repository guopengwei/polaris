export const MEDICATION_RECONCILIATION_NOT_ASSESSED_CONTEXT =
  "Medication list not reconciled. Medication interaction, contraindication, and dose/change assessment is unavailable until a current list with active status, dose, route, frequency, source, freshness, and licensed-clinician verification is provided." as const;

export const MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS =
  `# MEDICATION RECONCILIATION SAFETY
- Treat every medication name or medication-like string in patient context, document summaries, timelines, user messages, or prior AI output as historical and unreconciled unless the supplied record explicitly provides all of: active/current status, dose, route, frequency, named source, freshness/as-of time, and licensed-clinician verification.
- A heading such as "current medications" or a prior AI statement does not establish reconciliation. Do not fill missing medication fields from memory or inference.
- If any required reconciliation field is missing, conflicting, or stale, omit the medication list from clinical reasoning. Do not infer medication interactions, contraindications, duplicate therapy, adherence, toxicity attribution, or patient-specific dosing. State: "${MEDICATION_RECONCILIATION_NOT_ASSESSED_CONTEXT}"
- Keep medication-interaction and contraindication outputs empty or explicitly not_assessed when reconciliation is unavailable. Omission never means that the patient takes no medications or that no interaction exists.
- Even with a reconciled list, never direct the patient to start, stop, hold, resume, switch, or change the dose of a medication. Limit output to evidence-grounded questions for the treating licensed clinician or pharmacist.` as const;
