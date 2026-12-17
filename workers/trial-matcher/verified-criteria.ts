import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import { indexExplicitRegistryCriteria } from "./criteria";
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

// A line can be a factually correct description of an option yet not a
// requirement. Only a singleton, explicitly headed section can stand alone.
// Read the complete registry text, not the model's subset or clipped packet.
// Abstain rather than guessing at cross-section exceptions or cohort scope.
function standalonePredicates(source: string) {
  const criteria = indexExplicitRegistryCriteria(source);
  const standalone = new Map<string, string>();
  if (
    criteria.some((criterion) => !criterion.kind) ||
    /\b(?:if|unless|except\w*|otherwise|alternatively|either|or|cohorts?|arms?|subgroups?|strata|stratum|one of|any of|only for)\b|\[\.\.\.middle omitted/iu.test(
      source,
    )
  )
    return standalone;
  for (const kind of ["inclusion", "exclusion"] as const) {
    const section = criteria.filter((criterion) => criterion.kind === kind);
    if (section.length === 1 && section[0])
      standalone.set(kind, section[0].text);
  }
  return standalone;
}

export function guardCompactTrialDecision(
  assessment: TrialAssessment,
  language: string | undefined,
  context: string,
  registryCriteria: string,
): TrialAssessment {
  const standalone = standalonePredicates(registryCriteria);
  const dictionary = getMergedDictionary(
    resolveLanguagePreference(language ?? "en", "stored").effectiveLanguage,
  );
  const copy = dictionary.common.aiFallbacks;
  const labels = dictionary.dashboard.trials.resultsExperience.evidence;
  const findings: Finding[] = (assessment.criteria_assessments ?? []).map(
    (f) => {
      const fact =
        f.criterion_kind && standalone.get(f.criterion_kind) === f.criterion
          ? factReference(f, context)
          : null;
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
