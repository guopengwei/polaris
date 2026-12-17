import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { TrialAssessment } from "./types";

type Finding = NonNullable<TrialAssessment["criteria_assessments"]>[number];

// A model reference identifies the packet, not a fact. Bind only simple binary
// predicates to a dated, unambiguous qualitative row of the canonical snapshot.
// No free-text inference, age arithmetic, threshold/variant guessing or
// absence-as-negation. Any other mention of that marker requires manual review.
function factReference(finding: Finding, context: string): string | null {
  if (
    !finding.criterion_kind ||
    finding.result === "unclear" ||
    !finding.patient_evidence_refs.includes("patient:1") ||
    /INCOMPLETE CONTEXT|omitted|truncated/iu.test(context)
  )
    return null;
  const predicate =
    /^(HER2|ALK|ER|PR|ROS1|EGFR|BRAF|KRAS|HPV|HIV|HBV|HCV)[ -](positive|negative)\.?$/iu.exec(
      finding.criterion,
    );
  if (!predicate) return null;
  const marker = String(predicate[1]).toLowerCase();
  const expected = String(predicate[2]).toLowerCase();
  const lines = context.split(/\r?\n/u);
  const start = lines.indexOf("## Lab Results");
  if (
    start < 0 ||
    lines[start + 1] !==
      "| Test | Value | Range | Category | Relevance | Flagged | Observed |" ||
    lines[start + 2] !== "| --- | --- | --- | --- | --- | --- | --- |"
  )
    return null;
  let ref: string | null = null;
  let inTable = true;
  const token = new RegExp(`\\b${marker}\\b`, "iu");
  for (const [i, line] of lines.entries()) {
    if (i > start + 2 && !line.startsWith("| ")) inTable = false;
    if (!token.test(line)) continue;
    if (ref || i < start + 3 || !inTable || !line.endsWith(" |")) return null;
    const cells = line.slice(2, -2).split(" | ");
    const value = cells[1]?.toLowerCase();
    const date = cells[6] ?? "";
    if (
      cells.length !== 7 ||
      cells[0]?.toLowerCase() !== marker ||
      (value !== "positive" && value !== "negative") ||
      (value === expected) !== (finding.result === "met") ||
      !/^\d{4}-\d\d-\d\d$/u.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      Date.parse(date) > Date.now() ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      return null;
    ref = `patient:1:line:${i + 1}:${date}:${marker}:${value}`;
  }
  return ref;
}

export function guardCompactTrialDecision(
  assessment: TrialAssessment,
  language: string | undefined,
  context: string,
): TrialAssessment {
  const dictionary = getMergedDictionary(
    resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
  );
  const copy = dictionary.common.aiFallbacks;
  const labels = dictionary.dashboard.trials.resultsExperience.evidence;
  const findings: Finding[] = (assessment.criteria_assessments ?? []).map(
    (f) => {
      const fact = factReference(f, context);
      if (fact)
        return {
          ...f,
          patient_evidence_refs: ["patient:1", fact],
          missing_information: [],
        };
      const kind = f.criterion_kind
        ? labels[f.criterion_kind]
        : labels.unspecified;
      return {
        ...f,
        result: "unclear",
        patient_evidence_refs: [],
        missing_information: [
          formatTranslation(copy.trialSiteVerificationTemplate, {
            criterion: `${kind}: ${f.criterion}`,
          }),
        ],
      };
    },
  );
  const conflict = findings.some(
    (f) =>
      (f.criterion_kind === "inclusion" && f.result === "not_met") ||
      (f.criterion_kind === "exclusion" && f.result === "met"),
  );
  const unknown = findings.filter((f) => f.result === "unclear");
  const matches = findings.filter(
    (f) => f.criterion_kind === "inclusion" && f.result === "met",
  );
  const decision =
    assessment.decision === "Likely Ineligible" && conflict
      ? assessment.decision
      : assessment.decision === "Potential Fit" &&
          !conflict &&
          !unknown.length &&
          matches.length
        ? assessment.decision
        : "More Information Needed";
  // Derive every displayed claim from the checklist. Discard independent
  // model prose, scores and lists, including when a decision was downgraded.
  const reasons = findings.flatMap((f) => {
    if (f.result === "unclear") return [];
    const label =
      f.criterion_kind === "exclusion"
        ? f.result === "met"
          ? labels.exclusionMet
          : labels.exclusionNotMet
        : f.result === "met"
          ? labels.inclusionMet
          : labels.inclusionNotMet;
    return [`${label}: ${f.criterion}`];
  });
  return {
    decision,
    rationale: [...reasons, copy.manualReviewRequired].join("; "),
    matched_criteria: matches.map((f) => f.criterion),
    missing_information: findings.length
      ? unknown.flatMap((f) => f.missing_information)
      : [copy.manualReviewRequired],
    criteria_assessments: findings,
    score_breakdown: [],
  };
}
