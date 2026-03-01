import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
import { normalizeGuidelineAnalysisPayload } from "~/lib/guideline/report";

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
): string {
  switch (value) {
    case "compliant":
      return "Compliant";
    case "partially_compliant":
      return "Partially Compliant";
    case "needs_optimization":
      return "Needs Optimization";
    case "critical_gaps":
      return "Critical Gaps";
    default:
      return formatLabel(String(value));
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
}): string {
  const { payload, summary } = input;
  const lines: string[] = [
    "## Overall Assessment",
    `- Assessment: ${formatAssessment(payload.overallAssessment)}`,
    `- Compliance Score: ${payload.complianceScore}%`,
  ];

  if (
    hasText(payload.executiveSummary) &&
    (!hasText(summary) ||
      !hasComparableContent(summary, payload.executiveSummary))
  ) {
    lines.push("", "## Executive Summary", payload.executiveSummary.trim());
  }

  lines.push("", "## Diagnosis");

  if (hasText(payload.diagnosis.oneLineSummary)) {
    lines.push(payload.diagnosis.oneLineSummary.trim());
  }

  if (payload.diagnosis.tnmStaging) {
    const { tnmStaging } = payload.diagnosis;
    lines.push(
      "",
      "### TNM Staging",
      `- Tumor: ${normalizeText(tnmStaging.tumor.description)}`,
      `- Nodes: ${normalizeText(tnmStaging.nodes.description)}`,
      `- Metastasis: ${normalizeText(tnmStaging.metastasis.description)}`,
      `- Clinical Stage: ${normalizeText(tnmStaging.clinicalStage)}`,
      `- Stage Explanation: ${normalizeText(tnmStaging.stageExplanation)}`,
    );

    if (hasText(tnmStaging.tumor.visualImplication)) {
      lines.push(
        `- Tumor Visual Implication: ${normalizeText(tnmStaging.tumor.visualImplication)}`,
      );
    }
    if (hasText(tnmStaging.nodes.prognosticImplication)) {
      lines.push(
        `- Node Prognostic Implication: ${normalizeText(tnmStaging.nodes.prognosticImplication)}`,
      );
    }
  }

  if (payload.diagnosis.molecularProfile.length > 0) {
    lines.push("", "### Molecular Profile");
    lines.push("| Biomarker | Result | Type | Significance |");
    lines.push("| --- | --- | --- | --- |");

    for (const marker of payload.diagnosis.molecularProfile) {
      lines.push(
        `| ${escapeTableCell(marker.biomarker)} | ${escapeTableCell(marker.result)} | ${escapeTableCell(formatLabel(marker.markerType))} | ${escapeTableCell(marker.significance)} |`,
      );
    }
  }

  if (payload.diagnosis.criticalDataGaps.length > 0) {
    lines.push("", "### Critical Data Gaps");
    for (const gap of payload.diagnosis.criticalDataGaps) {
      lines.push(
        `- **${normalizeText(gap.missingTest)}** (Urgency: ${formatLabel(gap.urgency)}): ${normalizeText(gap.rationale)}`,
      );
    }
  }

  lines.push("", "## Treatment Strategy");

  if (payload.treatmentStrategy.decisionTree.length > 0) {
    lines.push("### Treatment Paths");
    for (const [
      index,
      path,
    ] of payload.treatmentStrategy.decisionTree.entries()) {
      const details: string[] = [];
      if (hasText(path.mechanism)) {
        details.push(`Mechanism: ${normalizeText(path.mechanism)}`);
      }
      if (hasText(path.evidenceLevel)) {
        details.push(`Evidence Level: ${normalizeText(path.evidenceLevel)}`);
      }
      if (hasText(path.nccnCategory)) {
        details.push(`NCCN Category: ${normalizeText(path.nccnCategory)}`);
      }
      if (path.protocol.length > 0) {
        details.push(
          `Protocol: ${path.protocol.map(normalizeText).join(", ")}`,
        );
      }
      if (path.contraindicationWarnings.length > 0) {
        details.push(
          `Contraindications: ${path.contraindicationWarnings.map(normalizeText).join("; ")}`,
        );
      }

      const suffix = details.length > 0 ? ` - ${details.join(" | ")}` : "";
      lines.push(`${index + 1}. **${normalizeText(path.pathName)}**${suffix}`);
    }
  }

  if (payload.treatmentStrategy.visualTimeline.length > 0) {
    lines.push("", "### Suggested Timeline");
    lines.push("| Phase | Estimated Duration | Description |");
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
    lines.push("", "### Clinical Trial Keywords");
    for (const entry of payload.treatmentStrategy.clinicalTrialKeywords) {
      lines.push(
        `- **${normalizeText(entry.mutation)}** (${normalizeText(entry.phase)}): ${entry.keywords.map(normalizeText).join(", ")}`,
      );
    }
  }

  lines.push("", "## Toxicity & Safety");

  if (payload.toxicityManagement.sideEffectMatrix.length > 0) {
    lines.push("### Side Effect Matrix");
    for (const profile of payload.toxicityManagement.sideEffectMatrix) {
      const details: string[] = [];
      if (profile.acute.length > 0) {
        details.push(`Acute: ${profile.acute.map(normalizeText).join("; ")}`);
      }
      if (profile.cumulative.length > 0) {
        details.push(
          `Cumulative: ${profile.cumulative.map(normalizeText).join("; ")}`,
        );
      }
      if (profile.longTerm.length > 0) {
        details.push(
          `Long Term: ${profile.longTerm.map(normalizeText).join("; ")}`,
        );
      }
      const suffix = details.length > 0 ? `: ${details.join(" | ")}` : "";
      lines.push(`- **${normalizeText(profile.drug)}**${suffix}`);
    }
  }

  if (payload.toxicityManagement.prehabilitationPlan.length > 0) {
    lines.push("", "### Prehabilitation Plan");
    for (const action of payload.toxicityManagement.prehabilitationPlan) {
      lines.push(
        `- **${normalizeText(action.action)}** (Timing: ${normalizeText(action.timing)}): ${normalizeText(action.rationale)}`,
      );
    }
  }

  lines.push("", "## Holistic Care");

  const nutrition = payload.holisticCare.nutritionalStrategy;
  if (hasText(nutrition.dietaryApproach)) {
    lines.push("### Nutrition Strategy");
    lines.push(
      `- Dietary Approach: ${normalizeText(nutrition.dietaryApproach)}`,
    );
  }

  if (nutrition.specificRecommendations.length > 0) {
    for (const recommendation of nutrition.specificRecommendations) {
      lines.push(`- Recommendation: ${normalizeText(recommendation)}`);
    }
  }

  if (nutrition.supplementInteractions.length > 0) {
    lines.push("", "### Supplement Interactions");
    lines.push("| Supplement | Interaction | Recommendation |");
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
    lines.push("", "### Psychosocial");
  }

  if (hasText(psychosocial.heritableRiskAnalysis)) {
    lines.push(
      `- Heritable Risk Analysis: ${normalizeText(psychosocial.heritableRiskAnalysis)}`,
    );
  }
  if (hasText(psychosocial.familialPattern)) {
    lines.push(
      `- Familial Pattern: ${formatLabel(psychosocial.familialPattern)}`,
    );
  }
  if (hasText(psychosocial.caregiverGuidance)) {
    lines.push(
      `- Caregiver Guidance: ${normalizeText(psychosocial.caregiverGuidance)}`,
    );
  }

  if (payload.questionsForDoctor.length > 0) {
    lines.push("", "## Questions for Doctor");
    for (const [index, question] of payload.questionsForDoctor.entries()) {
      const details: string[] = [];
      if (hasText(question.priority)) {
        details.push(`Priority: ${formatLabel(question.priority)}`);
      }
      if (hasText(question.context)) {
        details.push(`Context: ${normalizeText(question.context)}`);
      }
      const suffix = details.length > 0 ? ` (${details.join(" | ")})` : "";
      lines.push(`${index + 1}. ${normalizeText(question.question)}${suffix}`);
    }
  }

  return lines.join("\n").trim();
}

export function composeGuidelineMarkdown(input: {
  summary: string;
  analysis: string;
}): string {
  const summary = input.summary.trim();
  const analysis = input.analysis.trim();

  if (!analysis) {
    return summary;
  }

  const payload = parseGuidelinePayload(analysis);
  if (!payload) {
    return [summary, analysis].filter(Boolean).join("\n\n").trim();
  }

  const structuredAnalysis = formatStructuredGuidelineAnalysis({
    payload,
    summary,
  });

  if (!structuredAnalysis) {
    return [summary, analysis].filter(Boolean).join("\n\n").trim();
  }

  return [summary, structuredAnalysis].filter(Boolean).join("\n\n").trim();
}
