import { useTranslations } from "~/lib/i18n/context";
import type { TranslationDictionary } from "~/lib/i18n/types";
export type ResultsCopy =
  TranslationDictionary["dashboard"]["trials"]["resultsExperience"];

export const V4_COPY = {
  deterministicFinding: "Deterministic finding",
  clinicianConfirmedFinding: "Clinician-confirmed finding",
  clinicianRejectedFinding: "Clinician-rejected automatic finding",
  automaticUnconfirmedFinding: "Automatic finding — unconfirmed",
  rejectFinding: "Reject finding",
  correctFinding: "Correct finding",
  confirmReason: "Reason for confirming these automatic findings",
  exceptionReasonTemplate: "Reason to {decision} this finding",
  replacementStatePrompt: "Replacement state: met, not_met, or unknown",
  priorEventPrompt:
    "Prior criterion review event ID (required for correction lineage)",
  summaryLabel: "Automatic assessment summary",
  assessmentInconclusive: "Eligibility review inconclusive",
  assessmentHeading: "Eligibility review",
  inconclusiveExplanationTemplate:
    "Polaris could not confirm any of the {questions} study requirements from the records available. The study team must review them.",
  mixedExplanationTemplate:
    "This automatic review found {supported} supported requirements, {concerns} possible concerns, and {questions} items that still need verification.",
  supportedFindings: "Supported by records",
  possibleExclusions: "Possible concerns",
  reviewQuestionsHeading: "Questions to take to the study team",
  clinicalDetailNote:
    "Your care team can review the full protocol criteria and evidence behind this guide.",
  statusVariesByLocation: "Recruiting status varies by location",
  registryInformation: "Registry information",
  registryMayBeOutdated: "may be outdated",
  safetyStatement:
    "These automatic findings are unconfirmed and do not change review priority or study ordering.",
  confirmAllTemplate: "Confirm all {count} automatic findings",
  reviewStatusTemplate: "Criterion review {status}",
  reasonLabel: "Review reason",
  replacementStateLabel: "Replacement state",
  priorEventLabel: "Prior review event reference",
  replacementKindLabel: "Corrected evidence kind",
  replacementValueLabel: "Corrected evidence value",
  cancel: "Cancel",
  submit: "Submit review",
  required: "Complete every required field before submitting.",
} as const;

export function useResultsCopy(): ResultsCopy {
  return useTranslations().dashboard.trials.resultsExperience;
}
