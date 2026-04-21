import {
  fallbackDictionary,
  type TranslationDictionary,
} from "~/lib/i18n/dictionaries.sync.server";
import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";

import { trimTranslatedLabel } from "./localization";

function normalizeText(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && normalizeText(value).length > 0;
}

function formatLabel(value: string): string {
  return normalizeText(value)
    .replaceAll("_", " ")
    .replace(/\b\w/gu, (match) => match.toUpperCase());
}

function parseSecondOpinionPayload(
  rawReport: string,
  dictionary: TranslationDictionary,
) {
  const trimmed = rawReport.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("```")) {
    return null;
  }

  const parseAttempts = [
    trimmed,
    stripCodeFence(trimmed),
    sanitizeJsonControls(stripCodeFence(trimmed)),
  ];

  for (const candidate of parseAttempts) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      const fallback = dictionary.dashboard.secondOpinionPage.report.fallback;
      return normalizeSecondOpinionReport(parsed as never, {
        executiveSummary: fallback.executiveSummary,
        diagnosticCertaintyExplanation: fallback.diagnosticCertaintyExplanation,
        diagnosticQuality: fallback.diagnosticQuality,
        treatmentAssessment: fallback.treatmentAssessment,
        alignmentWithStandards: fallback.alignmentWithStandards,
        candidAssessment: fallback.candidAssessment,
      });
    } catch {
      // Try the next repair strategy.
    }
  }

  return null;
}

function stripCodeFence(value: string): string {
  const stripped = value
    .replace(/^```(?:json)?\s*/iu, "")
    .replace(/\s*```$/u, "");
  return stripped.trim();
}

function sanitizeJsonControls(value: string): string {
  let result = "";
  let inString = false;
  let escaped = false;

  for (const char of value) {
    if (!inString) {
      if (char === '"') {
        inString = true;
      }
      result += char;
      continue;
    }

    if (escaped) {
      escaped = false;
      result += char;
      continue;
    }

    if (char === "\\") {
      escaped = true;
      result += char;
      continue;
    }

    if (char === '"') {
      inString = false;
      result += char;
      continue;
    }

    if (char === "\n") {
      result += "\\n";
      continue;
    }
    if (char === "\r") {
      result += "\\r";
      continue;
    }
    if (char === "\t") {
      result += "\\t";
      continue;
    }

    if (char < " ") {
      result += " ";
      continue;
    }

    result += char;
  }

  return result;
}

function formatConfidence(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const labels =
    dictionary.dashboard.secondOpinionPage.report.badges.confidence;

  switch (value) {
    case "high":
      return labels.high;
    case "moderate":
      return labels.moderate;
    case "low":
      return labels.low;
    default:
      return formatLabel(value);
  }
}

function formatAssessment(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const labels =
    dictionary.dashboard.secondOpinionPage.report.diagnosticReview.assessment;

  switch (value) {
    case "high":
      return labels.high;
    case "moderate":
      return labels.moderate;
    case "needs_verification":
      return labels.needsVerification;
    default:
      return labels.unavailable;
  }
}

function formatPriority(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const labels = dictionary.dashboard.secondOpinionPage.report.badges.priority;

  switch (value) {
    case "critical":
      return labels.critical;
    case "important":
      return labels.important;
    case "helpful":
      return labels.helpful;
    default:
      return formatLabel(value);
  }
}

function formatUrgency(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const labels = dictionary.dashboard.secondOpinionPage.report.badges.urgency;

  switch (value) {
    case "immediate":
      return labels.immediate;
    case "high":
      return labels.high;
    case "moderate":
      return labels.moderate;
    case "routine":
      return labels.routine;
    default:
      return formatLabel(value);
  }
}

function formatSeverity(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const labels = dictionary.dashboard.secondOpinionPage.report.badges.severity;

  switch (value) {
    case "critical":
      return labels.critical;
    case "high":
      return labels.high;
    case "moderate":
      return labels.moderate;
    default:
      return formatLabel(value);
  }
}

function formatStructuredSecondOpinion(
  report: ReturnType<typeof normalizeSecondOpinionReport>,
  dictionary: TranslationDictionary,
  useLegacyEnglishCopy = false,
): string {
  const secondOpinionT = dictionary.dashboard.secondOpinionPage;
  const reportT = secondOpinionT.report;
  const diagnosticT = reportT.diagnosticReview;
  const treatmentT = reportT.treatmentOptions;
  const criticalIssuesT = reportT.criticalIssues;
  const actionPlanT = reportT.actionPlan;
  const urgencyLabel = trimTranslatedLabel(
    dictionary.dashboard.guidelines.markdown.labels.urgency,
  );
  const severityLabel = trimTranslatedLabel(
    dictionary.dashboard.selfReports.dialog.form.severityLabel,
  );
  const statusLabel = trimTranslatedLabel(
    dictionary.common.reports.fields.status,
  );
  const evidenceLabel = trimTranslatedLabel(treatmentT.labels.evidence);
  const rationaleLabel = trimTranslatedLabel(treatmentT.labels.rationale);
  const tradeoffsLabel = trimTranslatedLabel(treatmentT.labels.tradeoffs);
  const biomarkersLabel = trimTranslatedLabel(
    treatmentT.labels.relevantBiomarkers,
  );
  const alignmentLabel = trimTranslatedLabel(
    treatmentT.labels.alignmentWithStandards,
  );
  const assessmentLabel = trimTranslatedLabel(diagnosticT.labels.assessment);
  const confidenceLabel = trimTranslatedLabel(diagnosticT.labels.confidence);
  const explanationLabel = trimTranslatedLabel(diagnosticT.labels.explanation);
  const diagnosticQualityLabel = trimTranslatedLabel(
    diagnosticT.labels.diagnosticDataQuality,
  );
  const alternativeOptionsLabel = trimTranslatedLabel(
    secondOpinionT.section.defaultQuestionsItems.alternatives.title,
  );
  const trialMatchingLabel = trimTranslatedLabel(
    dictionary.dashboard.trials.matching.title,
  );
  const contextLabel = trimTranslatedLabel(actionPlanT.clipboard.contextLabel);
  const potentialImpactLabel = trimTranslatedLabel(
    criticalIssuesT.gaps.potentialImpactLabel,
  );
  const lines: string[] = [];

  if (hasText(report.executiveSummary)) {
    lines.push(
      `## ${reportT.executiveSummary.sections.executiveSummaryTitle}`,
      report.executiveSummary.trim(),
    );
  }

  lines.push(
    "",
    `## ${trimTranslatedLabel(reportT.executiveSummary.labels.overallConfidence)}`,
    `- ${formatConfidence(report.overallConfidence, dictionary)}`,
  );

  lines.push(
    "",
    `## ${trimTranslatedLabel(reportT.executiveSummary.labels.diagnosticCertainty)}`,
  );
  lines.push(
    `- ${assessmentLabel}: ${formatAssessment(report.diagnosticCertainty.assessment, dictionary)}`,
  );
  lines.push(
    `- ${confidenceLabel}: ${formatConfidence(report.diagnosticCertainty.confidence, dictionary)}`,
  );

  if (hasText(report.diagnosticCertainty.diagnosticQuality)) {
    lines.push(
      `- ${diagnosticQualityLabel}: ${normalizeText(report.diagnosticCertainty.diagnosticQuality)}`,
    );
  }

  if (hasText(report.diagnosticCertainty.explanation)) {
    lines.push(
      "",
      `### ${explanationLabel}`,
      normalizeText(report.diagnosticCertainty.explanation),
    );
  }

  if (report.diagnosticCertainty.differentialDiagnoses.length > 0) {
    lines.push("", `### ${diagnosticT.titles.differentialDiagnoses}`);
    for (const diff of report.diagnosticCertainty.differentialDiagnoses) {
      const title = [
        normalizeText(diff.condition),
        normalizeText(diff.likelihood),
      ]
        .filter(Boolean)
        .join(" — ");
      const details = hasText(diff.rationale)
        ? `: ${normalizeText(diff.rationale)}`
        : "";
      lines.push(`- ${title || dictionary.common.messages.unknown}${details}`);
    }
  }

  if (report.diagnosticCertainty.recommendedTests.length > 0) {
    lines.push("", `### ${diagnosticT.titles.recommendedTests}`);
    for (const test of report.diagnosticCertainty.recommendedTests) {
      const rationale = hasText(test.rationale)
        ? `: ${normalizeText(test.rationale)}`
        : "";
      lines.push(
        `- ${normalizeText(test.test)} (${urgencyLabel}: ${formatUrgency(test.urgency, dictionary)})${rationale}`,
      );
    }
  }

  lines.push(
    "",
    `## ${
      useLegacyEnglishCopy
        ? "Treatment Review"
        : reportT.executiveSummary.sections.treatmentOptionsTitle
    }`,
  );

  if (hasText(report.treatmentReview.currentApproachAssessment)) {
    lines.push(
      `### ${treatmentT.titles.currentApproachAssessment}`,
      normalizeText(report.treatmentReview.currentApproachAssessment),
    );
  }

  if (hasText(report.treatmentReview.alignmentWithStandards)) {
    lines.push(
      "",
      `### ${alignmentLabel}`,
      normalizeText(report.treatmentReview.alignmentWithStandards),
    );
  }

  if (report.treatmentReview.alternativeOptions.length > 0) {
    lines.push(
      "",
      `### ${trimTranslatedLabel(treatmentT.titles.alternativeOptions)}`,
    );
    for (const option of report.treatmentReview.alternativeOptions) {
      const details: string[] = [];
      if (hasText(option.evidenceLevel)) {
        details.push(
          `${evidenceLabel}: ${normalizeText(option.evidenceLevel)}`,
        );
      }
      if (option.nccnCategory) {
        details.push(`NCCN: ${option.nccnCategory}`);
      }
      if (hasText(option.confidence)) {
        details.push(
          `${confidenceLabel}: ${formatConfidence(option.confidence, dictionary)}`,
        );
      }
      if (hasText(option.rationale)) {
        details.push(`${rationaleLabel}: ${normalizeText(option.rationale)}`);
      }
      if (hasText(option.tradeoffs)) {
        details.push(`${tradeoffsLabel}: ${normalizeText(option.tradeoffs)}`);
      }
      const suffix = details.length > 0 ? ` | ${details.join(" | ")}` : "";
      lines.push(
        `- ${
          useLegacyEnglishCopy ? "Alternative options" : alternativeOptionsLabel
        }: ${normalizeText(option.name)}${suffix}`,
      );
    }
  }

  if (report.treatmentReview.clinicalTrialMatching.length > 0) {
    lines.push("", `### ${treatmentT.titles.clinicalTrials}`);
    for (const trial of report.treatmentReview.clinicalTrialMatching) {
      const details: string[] = [];
      if (trial.biomarkers.length > 0) {
        details.push(
          `${biomarkersLabel}: ${trial.biomarkers.map(normalizeText).join(", ")}`,
        );
      }
      if (trial.keywords.length > 0) {
        details.push(
          `${trimTranslatedLabel(treatmentT.labels.searchKeywords)} ${trial.keywords.map(normalizeText).join(", ")}`,
        );
      }
      const suffix = details.length > 0 ? ` | ${details.join(" | ")}` : "";
      lines.push(
        `- ${
          useLegacyEnglishCopy ? "Clinical trial matching" : trialMatchingLabel
        }: ${normalizeText(trial.indication)}${suffix}`,
      );
    }
  }

  if (report.treatmentReview.emergingTherapies.length > 0) {
    lines.push("", `### ${treatmentT.titles.emergingTherapies}`);
    for (const therapy of report.treatmentReview.emergingTherapies) {
      const details: string[] = [];
      if (hasText(therapy.status)) {
        details.push(`${statusLabel}: ${normalizeText(therapy.status)}`);
      }
      if (hasText(therapy.relevance)) {
        details.push(normalizeText(therapy.relevance));
      }
      const suffix = details.length > 0 ? ` | ${details.join(" | ")}` : "";
      lines.push(`- ${normalizeText(therapy.therapy)}${suffix}`);
    }
  }

  if (report.gapsIdentified.length > 0) {
    lines.push("", `## ${criticalIssuesT.gaps.title}`);
    for (const gap of report.gapsIdentified) {
      const impact = hasText(gap.impact)
        ? ` (${potentialImpactLabel}: ${normalizeText(gap.impact)})`
        : "";
      lines.push(
        `- ${normalizeText(gap.gap)} (${urgencyLabel}: ${formatUrgency(gap.urgency, dictionary)})${impact}`,
      );
    }
  }

  if (report.redFlags.length > 0) {
    lines.push("", `## ${criticalIssuesT.redFlags.title}`);
    for (const flag of report.redFlags) {
      const reasoning = hasText(flag.reasoning)
        ? `: ${normalizeText(flag.reasoning)}`
        : "";
      lines.push(
        `- ${normalizeText(flag.flag)} (${severityLabel}: ${formatSeverity(flag.severity, dictionary)})${reasoning}`,
      );
    }
  }

  if (report.questionsForOncologist.length > 0) {
    lines.push(
      "",
      `## ${
        useLegacyEnglishCopy
          ? "Questions for Oncologist"
          : actionPlanT.questions.title
      }`,
    );
    for (const question of report.questionsForOncologist) {
      const details: string[] = [
        `${trimTranslatedLabel(dictionary.todos.form.priority)}: ${formatPriority(question.priority, dictionary)}`,
      ];
      if (hasText(question.context)) {
        details.push(`${contextLabel}: ${normalizeText(question.context)}`);
      }
      lines.push(
        `- ${normalizeText(question.question)} (${details.join(" | ")})`,
      );
    }
  }

  if (report.patientActions.length > 0) {
    lines.push("", `## ${actionPlanT.patientActions.title}`);
    for (const action of report.patientActions) {
      const details: string[] = [
        `${urgencyLabel}: ${formatUrgency(action.urgency, dictionary)}`,
      ];
      if (hasText(action.rationale)) {
        details.push(`${rationaleLabel}: ${normalizeText(action.rationale)}`);
      }
      lines.push(`- ${normalizeText(action.action)} (${details.join(" | ")})`);
    }
  }

  if (hasText(report.candidAssessment)) {
    lines.push(
      "",
      `## ${reportT.candidAssessment.title}`,
      normalizeText(report.candidAssessment),
    );
  }

  if (report.keyTakeaways.length > 0) {
    lines.push("", `## ${reportT.executiveSummary.sections.keyTakeawaysTitle}`);
    for (const takeaway of report.keyTakeaways) {
      if (hasText(takeaway)) {
        lines.push(`- ${normalizeText(takeaway)}`);
      }
    }
  }

  return lines.join("\n").trim();
}

export function composeSecondOpinionMarkdown(input: {
  report: string;
  dictionary?: TranslationDictionary;
}): string {
  const report = input.report.trim();
  const dictionary = input.dictionary ?? fallbackDictionary;
  const useLegacyEnglishCopy = !input.dictionary;
  if (!report) {
    return "";
  }

  const payload = parseSecondOpinionPayload(report, dictionary);
  if (!payload) {
    return report;
  }

  return formatStructuredSecondOpinion(
    payload,
    dictionary,
    useLegacyEnglishCopy,
  );
}
