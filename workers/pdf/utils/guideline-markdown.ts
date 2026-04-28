import type {
  GuidelineAnalysisAudience,
  GuidelineAnalysisPayload,
} from "@workers/guideline/types";
import { normalizeGuidelineAnalysisPayload } from "~/lib/guideline/report";
import {
  fallbackDictionary,
  type TranslationDictionary,
} from "~/lib/i18n/dictionaries.sync.server";

import { trimTranslatedLabel } from "./localization";

function normalizeText(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

function escapeTableCell(value: string): string {
  return normalizeText(value).replaceAll("|", "\\|");
}

function formatLabel(value: string): string {
  return normalizeText(value)
    .replaceAll("_", " ")
    .replace(/\b\w/gu, (match) => match.toUpperCase());
}

function formatAssessment(
  value: GuidelineAnalysisPayload["overallAssessment"],
  dictionary: TranslationDictionary,
): string {
  const labels =
    dictionary.dashboard.guidelines.components.executiveSummary.assessment;

  switch (value) {
    case "compliant":
      return labels.compliant;
    case "partially_compliant":
      return labels.partiallyCompliant;
    case "needs_optimization":
      return labels.needsOptimization;
    case "critical_gaps":
      return labels.criticalGaps;
    default:
      return formatLabel(String(value));
  }
}

function formatUrgency(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const urgency = dictionary.dashboard.guidelines.components.utils.urgency;

  switch (value) {
    case "immediate":
      return urgency.immediate;
    case "high":
      return urgency.high;
    case "moderate":
      return urgency.moderate;
    default:
      return urgency.unknown;
  }
}

function formatMarkerType(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const markerType =
    dictionary.dashboard.guidelines.components.utils.markerType;

  switch (value) {
    case "prognostic":
      return markerType.prognostic;
    case "predictive":
      return markerType.predictive;
    case "both":
      return markerType.both;
    default:
      return markerType.unknown;
  }
}

function formatFamilialPattern(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const patterns = dictionary.dashboard.guidelines.components.holistic.patterns;

  switch (value) {
    case "likely_familial":
      return patterns.likelyFamilial;
    case "possibly_familial":
      return patterns.possiblyFamilial;
    case "likely_sporadic":
      return patterns.likelySporadic;
    default:
      return formatLabel(value);
  }
}

function formatPriority(
  value: string,
  dictionary: TranslationDictionary,
): string {
  const priority = dictionary.dashboard.guidelines.components.utils.priority;

  switch (value) {
    case "critical":
      return priority.critical;
    case "important":
      return priority.important;
    case "helpful":
      return priority.helpful;
    default:
      return priority.unknown;
  }
}

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && normalizeText(value).length > 0;
}

function hasComparableContent(a: string, b: string): boolean {
  const normalizeComparable = (value: string) =>
    normalizeText(value).replace(/[*_`~#>-]/gu, "");
  return normalizeComparable(a) === normalizeComparable(b);
}

function parseGuidelinePayload(
  rawAnalysis: string,
): GuidelineAnalysisPayload | null {
  const trimmed = rawAnalysis.trim();
  if (!trimmed.startsWith("{")) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return normalizeGuidelineAnalysisPayload(parsed);
  } catch {
    return null;
  }
}

function formatStructuredGuidelineAnalysis(input: {
  payload: GuidelineAnalysisPayload;
  summary: string;
  dictionary: TranslationDictionary;
  useLegacyEnglishCopy?: boolean;
}): string {
  const { payload, summary, dictionary, useLegacyEnglishCopy = false } = input;
  const guidelineT = dictionary.dashboard.guidelines;
  const markdownT = guidelineT.markdown;
  const labelT = markdownT.labels;
  const treatmentPathT = guidelineT.components.utils.treatmentPath;
  const priorityLabel = trimTranslatedLabel(dictionary.todos.form.priority);
  const assessmentLabel = trimTranslatedLabel(
    dictionary.common.reports.fields.assessment,
  );
  const complianceScoreLabel = trimTranslatedLabel(
    dictionary.common.reports.fields.complianceScore,
  );
  const lines: string[] = [
    `## ${guidelineT.components.executiveSummary.overallAssessment.title}`,
    `- ${assessmentLabel}: ${formatAssessment(payload.overallAssessment, dictionary)}`,
    `- ${complianceScoreLabel}: ${payload.complianceScore}%`,
  ];

  if (
    hasText(payload.executiveSummary) &&
    (!hasText(summary) ||
      !hasComparableContent(summary, payload.executiveSummary))
  ) {
    lines.push(
      "",
      `## ${markdownT.executiveSummary}`,
      payload.executiveSummary,
    );
  }

  lines.push("", `## ${markdownT.diagnosis}`);

  if (hasText(payload.diagnosis.oneLineSummary)) {
    lines.push(payload.diagnosis.oneLineSummary.trim());
  }

  if (payload.diagnosis.tnmStaging) {
    const { tnmStaging } = payload.diagnosis;
    lines.push(
      "",
      `### ${useLegacyEnglishCopy ? "TNM Staging" : markdownT.tnmStaging}`,
      `- ${labelT.tumor}: ${normalizeText(tnmStaging.tumor.description)}`,
      `- ${labelT.nodes}: ${normalizeText(tnmStaging.nodes.description)}`,
      `- ${labelT.metastasis}: ${normalizeText(tnmStaging.metastasis.description)}`,
      `- ${labelT.clinicalStage}: ${normalizeText(tnmStaging.clinicalStage)}`,
      `- ${labelT.stageExplanation}: ${normalizeText(tnmStaging.stageExplanation)}`,
    );

    if (hasText(tnmStaging.tumor.visualImplication)) {
      lines.push(
        `- ${labelT.visualImplication}: ${normalizeText(tnmStaging.tumor.visualImplication)}`,
      );
    }
    if (hasText(tnmStaging.nodes.prognosticImplication)) {
      lines.push(
        `- ${labelT.prognosticImplication}: ${normalizeText(tnmStaging.nodes.prognosticImplication)}`,
      );
    }
  }

  if (payload.diagnosis.molecularProfile.length > 0) {
    lines.push(
      "",
      `### ${
        useLegacyEnglishCopy ? "Molecular Profile" : markdownT.molecularProfile
      }`,
    );
    lines.push(
      `| ${labelT.biomarker} | ${labelT.result} | ${labelT.type} | ${labelT.significance} |`,
    );
    lines.push("| --- | --- | --- | --- |");

    for (const marker of payload.diagnosis.molecularProfile) {
      lines.push(
        `| ${escapeTableCell(marker.biomarker)} | ${escapeTableCell(marker.result)} | ${escapeTableCell(formatMarkerType(marker.markerType, dictionary))} | ${escapeTableCell(marker.significance)} |`,
      );
    }
  }

  if (payload.diagnosis.criticalDataGaps.length > 0) {
    lines.push(
      "",
      `### ${
        useLegacyEnglishCopy ? "Critical Data Gaps" : markdownT.criticalDataGaps
      }`,
    );
    for (const gap of payload.diagnosis.criticalDataGaps) {
      lines.push(
        `- **${normalizeText(gap.missingTest)}** (${labelT.urgency}: ${formatUrgency(gap.urgency, dictionary)}): ${normalizeText(gap.rationale)}`,
      );
    }
  }

  lines.push(
    "",
    `## ${
      useLegacyEnglishCopy ? "Treatment Strategy" : markdownT.treatmentStrategy
    }`,
  );

  if (payload.treatmentStrategy.decisionTree.length > 0) {
    lines.push(
      `### ${useLegacyEnglishCopy ? "Treatment Paths" : markdownT.treatmentPaths}`,
    );
    for (const [
      index,
      path,
    ] of payload.treatmentStrategy.decisionTree.entries()) {
      const details: string[] = [];
      if (hasText(path.mechanism)) {
        details.push(
          `${trimTranslatedLabel(treatmentPathT.mechanism)}: ${normalizeText(path.mechanism)}`,
        );
      }
      if (hasText(path.evidenceLevel)) {
        details.push(
          `${trimTranslatedLabel(treatmentPathT.evidence)}: ${normalizeText(path.evidenceLevel)}`,
        );
      }
      if (hasText(path.nccnCategory)) {
        details.push(`NCCN ${normalizeText(path.nccnCategory)}`);
      }
      if (path.protocol.length > 0) {
        details.push(
          `${trimTranslatedLabel(treatmentPathT.protocol)}: ${path.protocol.map(normalizeText).join(", ")}`,
        );
      }
      if (path.contraindicationWarnings.length > 0) {
        details.push(
          `${trimTranslatedLabel(treatmentPathT.contraindications)}: ${path.contraindicationWarnings.map(normalizeText).join("; ")}`,
        );
      }

      const suffix = details.length > 0 ? ` - ${details.join(" | ")}` : "";
      lines.push(`${index + 1}. **${normalizeText(path.pathName)}**${suffix}`);
    }
  }

  if (payload.treatmentStrategy.visualTimeline.length > 0) {
    lines.push(
      "",
      `### ${
        useLegacyEnglishCopy
          ? "Suggested Timeline"
          : markdownT.suggestedTimeline
      }`,
    );
    lines.push(
      `| ${labelT.phase} | ${labelT.estimatedDuration} | ${labelT.description} |`,
    );
    lines.push("| --- | --- | --- |");

    const sortedTimeline = [...payload.treatmentStrategy.visualTimeline].sort(
      (a, b) => a.sequence - b.sequence,
    );
    for (const phase of sortedTimeline) {
      lines.push(
        `| ${escapeTableCell(phase.phase)} | ${escapeTableCell(phase.estimatedDuration)} | ${escapeTableCell(phase.description)} |`,
      );
    }
  }

  if (payload.treatmentStrategy.clinicalTrialKeywords.length > 0) {
    lines.push(
      "",
      `### ${
        useLegacyEnglishCopy
          ? "Clinical Trial Keywords"
          : markdownT.clinicalTrialKeywords
      }`,
    );
    for (const entry of payload.treatmentStrategy.clinicalTrialKeywords) {
      lines.push(
        `- **${normalizeText(entry.mutation)}** (${normalizeText(entry.phase)}): ${entry.keywords.map(normalizeText).join(", ")}`,
      );
    }
  }

  lines.push(
    "",
    `## ${
      useLegacyEnglishCopy ? "Toxicity & Safety" : markdownT.toxicitySafety
    }`,
  );

  if (payload.toxicityManagement.sideEffectMatrix.length > 0) {
    lines.push(
      `### ${
        useLegacyEnglishCopy ? "Side Effect Matrix" : markdownT.sideEffectMatrix
      }`,
    );
    for (const profile of payload.toxicityManagement.sideEffectMatrix) {
      const details: string[] = [];
      if (profile.acute.length > 0) {
        details.push(
          `${labelT.acute}: ${profile.acute.map(normalizeText).join("; ")}`,
        );
      }
      if (profile.cumulative.length > 0) {
        details.push(
          `${labelT.cumulative}: ${profile.cumulative.map(normalizeText).join("; ")}`,
        );
      }
      if (profile.longTerm.length > 0) {
        details.push(
          `${labelT.longTerm}: ${profile.longTerm.map(normalizeText).join("; ")}`,
        );
      }
      const suffix = details.length > 0 ? `: ${details.join(" | ")}` : "";
      lines.push(`- **${normalizeText(profile.drug)}**${suffix}`);
    }
  }

  if (payload.toxicityManagement.prehabilitationPlan.length > 0) {
    lines.push(
      "",
      `### ${
        useLegacyEnglishCopy
          ? "Prehabilitation Plan"
          : markdownT.prehabilitationPlan
      }`,
    );
    for (const action of payload.toxicityManagement.prehabilitationPlan) {
      lines.push(
        `- **${normalizeText(action.action)}** (${labelT.timing}: ${normalizeText(action.timing)}): ${normalizeText(action.rationale)}`,
      );
    }
  }

  lines.push(
    "",
    `## ${useLegacyEnglishCopy ? "Holistic Care" : markdownT.holisticCare}`,
  );

  const nutrition = payload.holisticCare.nutritionalStrategy;
  if (hasText(nutrition.dietaryApproach)) {
    lines.push(
      `### ${
        useLegacyEnglishCopy
          ? "Nutrition Strategy"
          : markdownT.nutritionStrategy
      }`,
    );
    lines.push(
      `- ${labelT.dietaryApproach}: ${normalizeText(nutrition.dietaryApproach)}`,
    );
  }

  if (nutrition.specificRecommendations.length > 0) {
    for (const recommendation of nutrition.specificRecommendations) {
      lines.push(
        `- ${labelT.recommendations}: ${normalizeText(recommendation)}`,
      );
    }
  }

  if (nutrition.supplementInteractions.length > 0) {
    lines.push(
      "",
      `### ${
        useLegacyEnglishCopy
          ? "Supplement Interactions"
          : markdownT.supplementInteractions
      }`,
    );
    lines.push(
      `| ${trimTranslatedLabel(guidelineT.components.holistic.nutritional.table.supplement)} | ${labelT.interaction} | ${labelT.recommendations} |`,
    );
    lines.push("| --- | --- | --- |");
    for (const interaction of nutrition.supplementInteractions) {
      lines.push(
        `| ${escapeTableCell(interaction.supplement)} | ${escapeTableCell(interaction.interaction)} | ${escapeTableCell(interaction.recommendation)} |`,
      );
    }
  }

  const psychosocial = payload.holisticCare.psychosocial;
  if (
    hasText(psychosocial.heritableRiskAnalysis) ||
    hasText(psychosocial.caregiverGuidance) ||
    hasText(psychosocial.familialPattern)
  ) {
    lines.push(
      "",
      `### ${useLegacyEnglishCopy ? "Psychosocial" : markdownT.psychosocial}`,
    );
  }

  if (hasText(psychosocial.heritableRiskAnalysis)) {
    lines.push(
      `- ${labelT.heritableRiskAnalysis}: ${normalizeText(psychosocial.heritableRiskAnalysis)}`,
    );
  }
  if (hasText(psychosocial.familialPattern)) {
    lines.push(
      `- ${labelT.familialPattern}: ${formatFamilialPattern(psychosocial.familialPattern, dictionary)}`,
    );
  }
  if (hasText(psychosocial.caregiverGuidance)) {
    lines.push(
      `- ${labelT.caregiverGuidance}: ${normalizeText(psychosocial.caregiverGuidance)}`,
    );
  }

  if (payload.questionsForDoctor.length > 0) {
    lines.push(
      "",
      `## ${
        useLegacyEnglishCopy
          ? "Questions for Doctor"
          : guidelineT.analysis.patientOverview.questionsTitle
      }`,
    );
    for (const [index, question] of payload.questionsForDoctor.entries()) {
      const details: string[] = [];
      if (hasText(question.priority)) {
        details.push(
          `${priorityLabel}: ${formatPriority(question.priority, dictionary)}`,
        );
      }
      if (hasText(question.context)) {
        details.push(`${labelT.context}: ${normalizeText(question.context)}`);
      }
      const suffix = details.length > 0 ? ` (${details.join(" | ")})` : "";
      lines.push(`${index + 1}. ${normalizeText(question.question)}${suffix}`);
    }
  }

  return lines.join("\n").trim();
}

function formatStructuredCaregiverGuidelineAnalysis(input: {
  payload: GuidelineAnalysisPayload;
  summary: string;
  dictionary: TranslationDictionary;
}): string {
  const { payload, summary, dictionary } = input;
  const labelT = dictionary.dashboard.guidelines.markdown.labels;
  const caregiverT = dictionary.supportWorkspace.guidelines.caregiverReport;
  const priorityLabel = trimTranslatedLabel(dictionary.todos.form.priority);
  const assessmentLabel = trimTranslatedLabel(
    dictionary.common.reports.fields.assessment,
  );
  const complianceScoreLabel = trimTranslatedLabel(
    dictionary.common.reports.fields.complianceScore,
  );
  const lines: string[] = [
    `## ${caregiverT.summaryTitle}`,
    `- ${assessmentLabel}: ${formatAssessment(payload.overallAssessment, dictionary)}`,
    `- ${complianceScoreLabel}: ${payload.complianceScore}%`,
  ];

  if (
    hasText(payload.executiveSummary) &&
    (!hasText(summary) ||
      !hasComparableContent(summary, payload.executiveSummary))
  ) {
    lines.push("", payload.executiveSummary);
  }

  const tumorSections = formatTumorGuidelineSections({
    payload,
    summary,
    dictionary,
  });
  if (tumorSections) {
    lines.push(
      "",
      `## ${caregiverT.tumorGuidelineTitle}`,
      caregiverT.tumorGuidelineDescription,
      "",
      tumorSections,
    );
  }

  if (payload.diagnosis.criticalDataGaps.length > 0) {
    lines.push("", `## ${caregiverT.clarifyWithCareTeam}`);
    for (const gap of payload.diagnosis.criticalDataGaps) {
      lines.push(
        `- **${normalizeText(gap.missingTest)}** (${labelT.urgency}: ${formatUrgency(gap.urgency, dictionary)}): ${normalizeText(gap.rationale)}`,
      );
    }
  }

  if (payload.toxicityManagement.sideEffectMatrix.length > 0) {
    lines.push("", `## ${caregiverT.watchlistTitle}`);
    for (const profile of payload.toxicityManagement.sideEffectMatrix) {
      lines.push(`- **${normalizeText(profile.drug)}**`);
      if (profile.acute.length > 0) {
        lines.push(
          `  - ${caregiverT.watchNow}: ${profile.acute.map(normalizeText).join("; ")}`,
        );
      }
      if (profile.cumulative.length > 0) {
        lines.push(
          `  - ${caregiverT.trackOverTime}: ${profile.cumulative
            .map(normalizeText)
            .join("; ")}`,
        );
      }
      if (profile.longTerm.length > 0) {
        lines.push(
          `  - ${caregiverT.longerTermConcern}: ${profile.longTerm
            .map(normalizeText)
            .join("; ")}`,
        );
      }
    }
  }

  if (payload.treatmentStrategy.visualTimeline.length > 0) {
    lines.push("", `## ${caregiverT.careCadenceTitle}`);
    const sortedTimeline = [...payload.treatmentStrategy.visualTimeline].sort(
      (a, b) => a.sequence - b.sequence,
    );
    for (const phase of sortedTimeline) {
      lines.push(
        `${phase.sequence}. **${normalizeText(phase.phase)}** (${normalizeText(
          phase.estimatedDuration,
        )}): ${normalizeText(phase.description)}`,
      );
    }
  }

  if (payload.toxicityManagement.prehabilitationPlan.length > 0) {
    lines.push("", `## ${caregiverT.coordinationTitle}`);
    for (const action of payload.toxicityManagement.prehabilitationPlan) {
      lines.push(
        `- **${normalizeText(action.action)}** (${labelT.timing}: ${normalizeText(action.timing)}): ${normalizeText(action.rationale)}`,
      );
    }
  }

  const nutrition = payload.holisticCare.nutritionalStrategy;
  const psychosocial = payload.holisticCare.psychosocial;
  if (
    hasText(nutrition.dietaryApproach) ||
    nutrition.specificRecommendations.length > 0 ||
    hasText(psychosocial.caregiverGuidance)
  ) {
    lines.push("", `## ${caregiverT.supportTitle}`);
  }
  if (hasText(nutrition.dietaryApproach)) {
    lines.push(
      `- ${caregiverT.nutritionTitle}: ${normalizeText(nutrition.dietaryApproach)}`,
    );
  }
  for (const recommendation of nutrition.specificRecommendations) {
    lines.push(`  - ${normalizeText(recommendation)}`);
  }
  if (hasText(psychosocial.caregiverGuidance)) {
    lines.push(
      `- ${caregiverT.stressTitle}: ${normalizeText(psychosocial.caregiverGuidance)}`,
    );
  }

  if (payload.questionsForDoctor.length > 0) {
    lines.push("", `## ${caregiverT.questionsTitle}`);
    for (const [index, question] of payload.questionsForDoctor.entries()) {
      const details: string[] = [];
      if (hasText(question.priority)) {
        details.push(
          `${priorityLabel}: ${formatPriority(question.priority, dictionary)}`,
        );
      }
      if (hasText(question.context)) {
        details.push(`${labelT.context}: ${normalizeText(question.context)}`);
      }
      const suffix = details.length > 0 ? ` (${details.join(" | ")})` : "";
      lines.push(`${index + 1}. ${normalizeText(question.question)}${suffix}`);
    }
  }

  return lines.join("\n").trim();
}

function formatTumorGuidelineSections(input: {
  payload: GuidelineAnalysisPayload;
  summary: string;
  dictionary: TranslationDictionary;
}): string {
  const { payload, summary, dictionary } = input;
  const markdownT = dictionary.dashboard.guidelines.markdown;
  const structuredAnalysis = formatStructuredGuidelineAnalysis({
    payload,
    summary,
    dictionary,
    useLegacyEnglishCopy: false,
  });
  const diagnosisHeading = `## ${markdownT.diagnosis}`;
  const toxicityHeading = `## ${markdownT.toxicitySafety}`;
  const startIndex = structuredAnalysis.indexOf(diagnosisHeading);

  if (startIndex < 0) {
    return "";
  }

  const endIndex = structuredAnalysis.indexOf(
    `\n\n${toxicityHeading}`,
    startIndex,
  );
  const sectionMarkdown = structuredAnalysis
    .slice(startIndex, endIndex >= 0 ? endIndex : undefined)
    .trim();

  return sectionMarkdown.replace(/^(#{2,5}) /gmu, "#$1 ");
}

export function composeGuidelineMarkdown(input: {
  summary: string;
  analysis: string;
  audience?: GuidelineAnalysisAudience | string | null;
  dictionary?: TranslationDictionary;
}): string {
  const summary = input.summary.trim();
  const analysis = input.analysis.trim();
  const dictionary = input.dictionary ?? fallbackDictionary;
  const useLegacyEnglishCopy = !input.dictionary;

  if (!analysis) {
    return summary;
  }

  const payload = parseGuidelinePayload(analysis);
  if (!payload) {
    return [summary, analysis].filter(Boolean).join("\n\n").trim();
  }

  const structuredAnalysis =
    input.audience === "caregiver"
      ? formatStructuredCaregiverGuidelineAnalysis({
          payload,
          summary,
          dictionary,
        })
      : formatStructuredGuidelineAnalysis({
          payload,
          summary,
          dictionary,
          useLegacyEnglishCopy,
        });

  if (!structuredAnalysis) {
    return [summary, analysis].filter(Boolean).join("\n\n").trim();
  }

  return [summary, structuredAnalysis].filter(Boolean).join("\n\n").trim();
}
