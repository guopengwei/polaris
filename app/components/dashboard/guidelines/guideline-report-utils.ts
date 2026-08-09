import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import type { TranslationDictionary } from "~/lib/i18n/types";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import type {
  GuidelineAnalysisView,
  GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { formatDate } from "~/lib/utils";

export type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

const MIN_SELECTABLE_GUIDELINE_CONFIDENCE = 0.5;

export function isGuidelineJobPending(
  job: Pick<GuidelineJobView, "status"> | null | undefined,
) {
  return isActiveOrPendingLlmJobStatus(job?.status);
}

export function extractRecommendationResults(
  job: Pick<GuidelineJobView, "result"> | null | undefined,
): GuidelineRecommendation[] {
  if (!job || !job.result) return [];
  try {
    return extractRecommendationResultsFromPayload(job.result);
  } catch {
    return [];
  }
}

export function extractRecommendationResultsFromPayload(
  payload: unknown,
): GuidelineRecommendation[] {
  return extractSelectableRecommendations(payload);
}

function extractSelectableRecommendations(
  payload: unknown,
): GuidelineRecommendation[] {
  if (!payload || typeof payload !== "object") return [];
  const recommendations = (payload as { recommendations?: unknown })
    .recommendations;
  if (!Array.isArray(recommendations)) return [];

  return recommendations.filter(
    (value): value is GuidelineRecommendation => {
      if (!value || typeof value !== "object") return false;
      const candidate = value as Record<string, unknown>;
      return (
        typeof candidate.guidelineId === "string" &&
        candidate.guidelineId.trim().length > 0 &&
        typeof candidate.rationale === "string" &&
        candidate.rationale.trim().length > 0 &&
        typeof candidate.confidence === "number" &&
        Number.isFinite(candidate.confidence) &&
        candidate.confidence >= MIN_SELECTABLE_GUIDELINE_CONFIDENCE &&
        candidate.confidence <= 1
      );
    },
  );
}

export function formatGuidelineReportMarkdown(input: {
  report: GuidelineAnalysisView["comprehensiveReport"];
  guidelineId: string;
  guidelineSummary: NccnGuidelineSummary | null;
  guidelineReference: NccnGuidelineView | null;
  patientName: string | null;
  generatedAt: string | null;
  referenceId: string;
  language: string;
  reportTitle: string;
  reportCopy: TranslationDictionary["common"]["reports"];
  assessmentCopy: TranslationDictionary["dashboard"]["guidelines"]["components"]["executiveSummary"]["assessment"];
  markdownCopy: TranslationDictionary["dashboard"]["guidelines"]["markdown"];
}): string {
  if (!input.report) return "";

  const escapeTableCell = (value: string) =>
    value.replaceAll("|", "\\|").replace(/\s+/g, " ").trim();

  const formatLabel = (value: string) =>
    value
      .trim()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (match) => match.toUpperCase());

  const { markdownCopy: m } = input;
  const { labels: l } = m;

  const assessmentLabel = (() => {
    switch (input.report.overallAssessment) {
      case "compliant":
        return input.assessmentCopy.compliant;
      case "partially_compliant":
        return input.assessmentCopy.partiallyCompliant;
      case "needs_optimization":
        return input.assessmentCopy.needsOptimization;
      case "critical_gaps":
        return input.assessmentCopy.criticalGaps;
      default:
        return formatLabel(String(input.report.overallAssessment));
    }
  })();

  const generatedAt = input.generatedAt
    ? formatDate(input.generatedAt, "yyyy-MM-dd", input.language)
    : formatDate(new Date(), "yyyy-MM-dd", input.language);
  const guidelineLabel = input.guidelineSummary?.title ?? input.guidelineId;
  const guidelineDescriptor = input.guidelineSummary?.metaLabel
    ? `${guidelineLabel} • ${input.guidelineSummary.metaLabel}`
    : guidelineLabel;

  const lines: string[] = [
    `# ${input.reportTitle}`,
    "",
    input.reportCopy.tagline,
    "",
    `- ${input.reportCopy.fields.patient}: ${input.patientName || input.reportCopy.anonymousPatient}`,
    `- ${input.reportCopy.fields.generated}: ${generatedAt}`,
    `- ${input.reportCopy.fields.guideline}: ${guidelineDescriptor}`,
    `- ${input.reportCopy.fields.language}: ${input.language}`,
    `- ${input.reportCopy.fields.assessment}: ${assessmentLabel}`,
    `- ${input.reportCopy.fields.complianceScore}: ${input.report.complianceScore === null ? "—" : `${input.report.complianceScore}%`}`,
    "",
    `## ${m.executiveSummary}`,
    input.report.executiveSummary.trim(),
  ];

  lines.push("", `## ${m.diagnosis}`, `### ${m.oneLineSummary}`);
  lines.push(input.report.diagnosis.oneLineSummary.trim());

  if (input.report.diagnosis.tnmStaging) {
    const tnm = input.report.diagnosis.tnmStaging;
    lines.push("", `### ${m.tnmStaging}`);
    lines.push(`- ${l.tumor}: ${tnm.tumor.description.trim()}`);
    lines.push(
      `  - ${l.visualImplication}: ${tnm.tumor.visualImplication.trim()}`,
    );
    lines.push(`- ${l.nodes}: ${tnm.nodes.description.trim()}`);
    lines.push(
      `  - ${l.prognosticImplication}: ${tnm.nodes.prognosticImplication.trim()}`,
    );
    lines.push(`- ${l.metastasis}: ${tnm.metastasis.description.trim()}`);
    lines.push(`- ${l.clinicalStage}: ${tnm.clinicalStage.trim()}`);
    lines.push(`- ${l.stageExplanation}: ${tnm.stageExplanation.trim()}`);
  }

  if (input.report.diagnosis.molecularProfile.length > 0) {
    lines.push("", `### ${m.molecularProfile}`);
    lines.push(
      `| ${l.biomarker} | ${l.result} | ${l.type} | ${l.significance} |`,
    );
    lines.push("| --- | --- | --- | --- |");
    for (const marker of input.report.diagnosis.molecularProfile) {
      lines.push(
        `| ${escapeTableCell(marker.biomarker)} | ${escapeTableCell(marker.result)} | ${escapeTableCell(formatLabel(marker.markerType))} | ${escapeTableCell(marker.significance)} |`,
      );
    }
  }

  if (input.report.diagnosis.criticalDataGaps.length > 0) {
    lines.push("", `### ${m.criticalDataGaps}`);
    for (const gap of input.report.diagnosis.criticalDataGaps) {
      lines.push(
        `- **${gap.missingTest.trim()}** (${l.urgency}: ${formatLabel(gap.urgency)}): ${gap.rationale.trim()}`,
      );
    }
  }

  lines.push("", `## ${m.treatmentStrategy}`);
  if (input.report.treatmentStrategy.decisionTree.length > 0) {
    lines.push(`### ${m.treatmentPaths}`);
    for (const [
      index,
      path,
    ] of input.report.treatmentStrategy.decisionTree.entries()) {
      lines.push(
        `${index + 1}. **${path.pathName.trim()}** (Evidence: ${path.evidenceLevel.trim()}, NCCN: ${path.nccnCategory.trim()})`,
      );
      if (path.mechanism.trim()) {
        lines.push(`   - ${l.mechanism}: ${path.mechanism.trim()}`);
      }
      if (path.protocol.length > 0) {
        lines.push(`   - ${l.protocol}:`);
        for (const step of path.protocol) {
          lines.push(`     - ${step.trim()}`);
        }
      }
      if (path.contraindicationWarnings.length > 0) {
        lines.push(`   - ${l.contraindications}:`);
        for (const warning of path.contraindicationWarnings) {
          lines.push(`     - ${warning.trim()}`);
        }
      }
    }
  }

  if (input.report.treatmentStrategy.visualTimeline.length > 0) {
    lines.push("", `### ${m.suggestedTimeline}`);
    lines.push(`| ${l.phase} | ${l.estimatedDuration} | ${l.description} |`);
    lines.push("| --- | --- | --- |");
    const sortedTimeline = [
      ...input.report.treatmentStrategy.visualTimeline,
    ].sort((left, right) => left.sequence - right.sequence);
    for (const phase of sortedTimeline) {
      lines.push(
        `| ${escapeTableCell(phase.phase)} | ${escapeTableCell(phase.estimatedDuration)} | ${escapeTableCell(phase.description)} |`,
      );
    }
  }

  if (input.report.treatmentStrategy.clinicalTrialKeywords.length > 0) {
    lines.push("", `### ${m.clinicalTrialKeywords}`);
    for (const match of input.report.treatmentStrategy.clinicalTrialKeywords) {
      lines.push(
        `- **${match.mutation.trim()}** (${l.phase}: ${match.phase.trim()}): ${match.keywords.join(", ")}`,
      );
    }
  }

  lines.push("", `## ${m.toxicitySafety}`);
  if (input.report.toxicityManagement.sideEffectMatrix.length > 0) {
    lines.push(`### ${m.sideEffectMatrix}`);
    for (const profile of input.report.toxicityManagement.sideEffectMatrix) {
      lines.push(`- **${profile.drug.trim()}**`);
      if (profile.acute.length > 0) {
        lines.push(`  - ${l.acute}: ${profile.acute.join("; ")}`);
      }
      if (profile.cumulative.length > 0) {
        lines.push(`  - ${l.cumulative}: ${profile.cumulative.join("; ")}`);
      }
      if (profile.longTerm.length > 0) {
        lines.push(`  - ${l.longTerm}: ${profile.longTerm.join("; ")}`);
      }
    }
  }

  if (input.report.toxicityManagement.prehabilitationPlan.length > 0) {
    lines.push("", `### ${m.prehabilitationPlan}`);
    for (const action of input.report.toxicityManagement.prehabilitationPlan) {
      lines.push(
        `- **${action.action.trim()}** (${l.timing}: ${action.timing.trim()}): ${action.rationale.trim()}`,
      );
    }
  }

  lines.push("", `## ${m.holisticCare}`);
  const nutrition = input.report.holisticCare.nutritionalStrategy;
  lines.push(`### ${m.nutritionStrategy}`);
  lines.push(`- ${l.dietaryApproach}: ${nutrition.dietaryApproach.trim()}`);
  if (nutrition.specificRecommendations.length > 0) {
    lines.push(`- ${l.recommendations}:`);
    for (const recommendation of nutrition.specificRecommendations) {
      lines.push(`  - ${recommendation.trim()}`);
    }
  }
  if (nutrition.supplementInteractions.length > 0) {
    lines.push("", `### ${m.supplementInteractions}`);
    lines.push(
      `| ${input.markdownCopy.labels.biomarker} | ${l.interaction} | ${l.recommendations} |`,
    );
    lines.push("| --- | --- | --- |");
    for (const interaction of nutrition.supplementInteractions) {
      lines.push(
        `| ${escapeTableCell(interaction.supplement)} | ${escapeTableCell(interaction.interaction)} | ${escapeTableCell(interaction.recommendation)} |`,
      );
    }
  }

  const psychosocial = input.report.holisticCare.psychosocial;
  lines.push("", `### ${m.psychosocial}`);
  if (psychosocial.heritableRiskAnalysis.trim()) {
    lines.push(
      `- ${l.heritableRiskAnalysis}: ${psychosocial.heritableRiskAnalysis.trim()}`,
    );
  }
  lines.push(
    `- ${l.familialPattern}: ${formatLabel(psychosocial.familialPattern)}`,
  );
  if (psychosocial.caregiverGuidance.trim()) {
    lines.push(
      `- ${l.caregiverGuidance}: ${psychosocial.caregiverGuidance.trim()}`,
    );
  }

  if (input.report.questionsForDoctor.length > 0) {
    lines.push("", `## ${l.doctorDiscussionGuide}`);

    const byPriority = new Map<
      string,
      typeof input.report.questionsForDoctor
    >();
    for (const question of input.report.questionsForDoctor) {
      const key = question.priority;
      const current = byPriority.get(key) ?? [];
      current.push(question);
      byPriority.set(key, current);
    }

    const priorityOrder = ["critical", "important", "helpful"] as const;
    for (const priority of priorityOrder) {
      const questions = byPriority.get(priority);
      if (!questions || questions.length === 0) continue;
      lines.push(`### ${formatLabel(priority)}`);
      for (const question of questions) {
        lines.push(`- ${question.question.trim()}`);
        if (question.context.trim()) {
          lines.push(`  - ${l.context}: ${question.context.trim()}`);
        }
      }
      lines.push("");
    }
  }

  if (input.guidelineReference?.sections.keyPoints) {
    lines.push("", `## ${input.guidelineReference.sections.keyPoints.heading}`);
    lines.push(input.guidelineReference.sections.keyPoints.content.trim());
  }

  if (input.guidelineReference?.sections.questionsToAsk) {
    lines.push(
      "",
      `## ${input.guidelineReference.sections.questionsToAsk.heading}`,
    );
    lines.push(input.guidelineReference.sections.questionsToAsk.content.trim());
  }

  if (input.guidelineReference?.sections.glossary) {
    lines.push("", `## ${input.guidelineReference.sections.glossary.heading}`);
    lines.push(input.guidelineReference.sections.glossary.content.trim());
  }

  const includedReferenceHeadings = new Set(
    [
      input.guidelineReference?.sections.keyPoints?.heading,
      input.guidelineReference?.sections.questionsToAsk?.heading,
      input.guidelineReference?.sections.glossary?.heading,
    ].filter((heading): heading is string => Boolean(heading)),
  );
  const referenceSections =
    input.guidelineReference?.referenceSections.filter(
      (section) => !includedReferenceHeadings.has(section.heading),
    ) ?? [];
  for (const section of referenceSections.slice(0, 4)) {
    lines.push("", `## ${section.heading}`);
    lines.push(section.content.trim());
  }

  lines.push(
    "---",
    "",
    input.reportCopy.markdown.disclaimer,
    "",
    input.reportCopy.url,
  );

  return lines.join("\n").trim();
}
