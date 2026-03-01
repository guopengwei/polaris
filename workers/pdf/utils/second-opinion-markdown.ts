import { normalizeSecondOpinionReport } from "~/lib/second-opinion/report";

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

function parseSecondOpinionPayload(rawReport: string) {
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
      return normalizeSecondOpinionReport(parsed as never, {
        executiveSummary: "Second opinion summary unavailable.",
        diagnosticCertaintyExplanation:
          "Additional diagnostic confirmation may be needed.",
        diagnosticQuality: "Diagnostic data quality could not be determined.",
        treatmentAssessment: "Current treatment assessment unavailable.",
        alignmentWithStandards: "Alignment with standards unavailable.",
        candidAssessment: "Discuss next steps with your oncology team.",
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

function formatStructuredSecondOpinion(
  report: ReturnType<typeof normalizeSecondOpinionReport>,
): string {
  const lines: string[] = [];

  if (hasText(report.executiveSummary)) {
    lines.push("## Executive Summary", report.executiveSummary.trim());
  }

  lines.push(
    "",
    "## Overall Confidence",
    `- ${formatLabel(report.overallConfidence)}`,
  );

  lines.push("", "## Diagnostic Certainty");
  lines.push(
    `- Assessment: ${formatLabel(report.diagnosticCertainty.assessment)}`,
  );
  lines.push(
    `- Confidence: ${formatLabel(report.diagnosticCertainty.confidence)}`,
  );

  if (hasText(report.diagnosticCertainty.diagnosticQuality)) {
    lines.push(
      `- Diagnostic quality: ${normalizeText(report.diagnosticCertainty.diagnosticQuality)}`,
    );
  }

  if (hasText(report.diagnosticCertainty.explanation)) {
    lines.push(
      "",
      "### Explanation",
      normalizeText(report.diagnosticCertainty.explanation),
    );
  }

  if (report.diagnosticCertainty.differentialDiagnoses.length > 0) {
    lines.push("", "### Differential Diagnoses");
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
      lines.push(`- ${title || "Differential"}${details}`);
    }
  }

  if (report.diagnosticCertainty.recommendedTests.length > 0) {
    lines.push("", "### Recommended Tests");
    for (const test of report.diagnosticCertainty.recommendedTests) {
      const rationale = hasText(test.rationale)
        ? `: ${normalizeText(test.rationale)}`
        : "";
      lines.push(
        `- ${normalizeText(test.test)} (Urgency: ${formatLabel(test.urgency)})${rationale}`,
      );
    }
  }

  lines.push("", "## Treatment Review");

  if (hasText(report.treatmentReview.currentApproachAssessment)) {
    lines.push(
      "### Current Approach Assessment",
      normalizeText(report.treatmentReview.currentApproachAssessment),
    );
  }

  if (hasText(report.treatmentReview.alignmentWithStandards)) {
    lines.push(
      "",
      "### Alignment With Standards",
      normalizeText(report.treatmentReview.alignmentWithStandards),
    );
  }

  if (report.treatmentReview.alternativeOptions.length > 0) {
    lines.push("", "### Alternative Options");
    for (const option of report.treatmentReview.alternativeOptions) {
      const details: string[] = [];
      if (hasText(option.evidenceLevel)) {
        details.push(`Evidence: ${normalizeText(option.evidenceLevel)}`);
      }
      if (option.nccnCategory) {
        details.push(`NCCN: ${option.nccnCategory}`);
      }
      if (hasText(option.confidence)) {
        details.push(`Confidence: ${formatLabel(option.confidence)}`);
      }
      if (hasText(option.rationale)) {
        details.push(`Rationale: ${normalizeText(option.rationale)}`);
      }
      if (hasText(option.tradeoffs)) {
        details.push(`Tradeoffs: ${normalizeText(option.tradeoffs)}`);
      }
      const suffix = details.length > 0 ? ` | ${details.join(" | ")}` : "";
      lines.push(
        `- Alternative options: ${normalizeText(option.name)}${suffix}`,
      );
    }
  }

  if (report.treatmentReview.clinicalTrialMatching.length > 0) {
    lines.push("", "### Clinical Trial Matching");
    for (const trial of report.treatmentReview.clinicalTrialMatching) {
      const details: string[] = [];
      if (trial.biomarkers.length > 0) {
        details.push(
          `Biomarkers: ${trial.biomarkers.map(normalizeText).join(", ")}`,
        );
      }
      if (trial.keywords.length > 0) {
        details.push(
          `Keywords: ${trial.keywords.map(normalizeText).join(", ")}`,
        );
      }
      const suffix = details.length > 0 ? ` | ${details.join(" | ")}` : "";
      lines.push(
        `- Clinical trial matching: ${normalizeText(trial.indication)}${suffix}`,
      );
    }
  }

  if (report.treatmentReview.emergingTherapies.length > 0) {
    lines.push("", "### Emerging Therapies");
    for (const therapy of report.treatmentReview.emergingTherapies) {
      const details: string[] = [];
      if (hasText(therapy.status)) {
        details.push(`Status: ${normalizeText(therapy.status)}`);
      }
      if (hasText(therapy.relevance)) {
        details.push(`Relevance: ${normalizeText(therapy.relevance)}`);
      }
      const suffix = details.length > 0 ? ` | ${details.join(" | ")}` : "";
      lines.push(`- ${normalizeText(therapy.therapy)}${suffix}`);
    }
  }

  if (report.gapsIdentified.length > 0) {
    lines.push("", "## Gaps Identified");
    for (const gap of report.gapsIdentified) {
      const impact = hasText(gap.impact)
        ? `: ${normalizeText(gap.impact)}`
        : "";
      lines.push(
        `- ${normalizeText(gap.gap)} (Urgency: ${formatLabel(gap.urgency)})${impact}`,
      );
    }
  }

  if (report.redFlags.length > 0) {
    lines.push("", "## Red Flags");
    for (const flag of report.redFlags) {
      const reasoning = hasText(flag.reasoning)
        ? `: ${normalizeText(flag.reasoning)}`
        : "";
      lines.push(
        `- ${normalizeText(flag.flag)} (Severity: ${formatLabel(flag.severity)})${reasoning}`,
      );
    }
  }

  if (report.questionsForOncologist.length > 0) {
    lines.push("", "## Questions for Oncologist");
    for (const question of report.questionsForOncologist) {
      const details: string[] = [`Priority: ${formatLabel(question.priority)}`];
      if (hasText(question.context)) {
        details.push(`Context: ${normalizeText(question.context)}`);
      }
      lines.push(
        `- ${normalizeText(question.question)} (${details.join(" | ")})`,
      );
    }
  }

  if (report.patientActions.length > 0) {
    lines.push("", "## Patient Actions");
    for (const action of report.patientActions) {
      const details: string[] = [`Urgency: ${formatLabel(action.urgency)}`];
      if (hasText(action.rationale)) {
        details.push(`Rationale: ${normalizeText(action.rationale)}`);
      }
      lines.push(`- ${normalizeText(action.action)} (${details.join(" | ")})`);
    }
  }

  if (hasText(report.candidAssessment)) {
    lines.push(
      "",
      "## Candid Assessment",
      normalizeText(report.candidAssessment),
    );
  }

  if (report.keyTakeaways.length > 0) {
    lines.push("", "## Key Takeaways");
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
}): string {
  const report = input.report.trim();
  if (!report) {
    return "";
  }

  const payload = parseSecondOpinionPayload(report);
  if (!payload) {
    return report;
  }

  return formatStructuredSecondOpinion(payload);
}
