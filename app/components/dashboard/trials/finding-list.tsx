import { AlertTriangleIcon } from "lucide-react";
import { formatTranslation } from "~/lib/i18n/format";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  CriterionFinding,
  FindingState,
} from "~/lib/trial-candidate-assessment/contracts";
import { ReviewAuthorityLabel } from "./evidence-review-actions";
import {
  type ResultsCopy,
  useResultsCopy,
  V4_COPY,
} from "./trial-results-copy";

function findingConcern(
  finding: CriterionFinding,
  copy: ResultsCopy,
): string | null {
  if (finding.criterionKind === "exclusion" && finding.state === "met") {
    return copy.evidence.exclusionConcern;
  }
  if (finding.criterionKind === "inclusion" && finding.state === "not_met") {
    return copy.evidence.inclusionConcern;
  }
  return null;
}

function findingSectionCopy(
  copy: ResultsCopy,
  hasUnspecifiedFindings: boolean,
) {
  return {
    inclusion: {
      heading: copy.evidence.inclusion,
      labels: {
        met: copy.evidence.inclusionMet,
        not_met: copy.evidence.inclusionNotMet,
        unknown: copy.evidence.needsReview,
      },
      countsTemplate: copy.evidence.inclusionCountsTemplate,
      emptyMessage: hasUnspecifiedFindings
        ? copy.evidence.inclusionKindUnavailable
        : copy.evidence.inclusionNone,
    },
    exclusion: {
      heading: copy.evidence.exclusion,
      labels: {
        met: copy.evidence.exclusionMet,
        not_met: copy.evidence.exclusionNotMet,
        unknown: copy.evidence.needsReview,
      },
      countsTemplate: copy.evidence.exclusionCountsTemplate,
      emptyMessage: hasUnspecifiedFindings
        ? copy.evidence.exclusionKindUnavailable
        : copy.evidence.exclusionNone,
    },
    unspecified: {
      heading: copy.evidence.unspecified,
      labels: {
        met: copy.evidence.met,
        not_met: copy.evidence.notMet,
        unknown: copy.evidence.needsReview,
      },
      countsTemplate: copy.evidence.unspecifiedCountsTemplate,
      emptyMessage: copy.evidence.unspecifiedNone,
    },
  } satisfies Record<
    CriterionFinding["criterionKind"],
    {
      heading: string;
      labels: Record<FindingState, string>;
      countsTemplate: string;
      emptyMessage: string;
    }
  >;
}

export function FindingList({
  candidate,
  kind,
  presentation,
  onReviewException,
}: {
  candidate: CandidatePresentation;
  kind: "inclusion" | "exclusion" | "unspecified";
  presentation: AssessmentPresentation;
  onReviewException?: (
    finding: CriterionFinding,
    decision: "reject" | "correct",
  ) => void;
}) {
  const copy = useResultsCopy();
  const findings = candidate.criterionFindings.filter(
    (finding) => finding.criterionKind === kind,
  );
  const hasUnspecifiedFindings = candidate.criterionFindings.some(
    (finding) => finding.criterionKind === "unspecified",
  );
  const sectionCopy = findingSectionCopy(copy, hasUnspecifiedFindings)[kind];
  const counts = {
    met: findings.filter((finding) => finding.state === "met").length,
    notMet: findings.filter((finding) => finding.state === "not_met").length,
    unknown: findings.filter((finding) => finding.state === "unknown").length,
  };
  const evidence = presentation.sensitiveEvidence?.patientEvidence ?? [];

  return (
    <section className="space-y-2" aria-labelledby={`${candidate.id}-${kind}`}>
      <h4 id={`${candidate.id}-${kind}`} className="font-semibold text-sm">
        {sectionCopy.heading}
      </h4>
      {findings.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          {candidate.clinicalReviewWithheld
            ? copy.evidence.restrictedEvidence
            : sectionCopy.emptyMessage}
        </p>
      ) : (
        <>
          <p className="text-muted-foreground text-xs">
            {formatTranslation(sectionCopy.countsTemplate, counts)}
          </p>
          <details className="rounded-md border bg-background p-3">
            <summary className="min-h-11 cursor-pointer font-medium text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {formatTranslation(copy.evidence.reviewAllTemplate, {
                kind,
                count: findings.length,
              })}
            </summary>
            <ol className="mt-3 space-y-3">
              {findings.map((finding) => {
                const concern = findingConcern(finding, copy);
                const permittedEvidence = finding.patientEvidenceRefs.flatMap(
                  (reference) =>
                    evidence.filter((item) => item.id === reference),
                );
                return (
                  <li
                    key={finding.criterionId}
                    className="space-y-1 border-t pt-3 first:border-0 first:pt-0"
                  >
                    <p className="font-medium text-sm">
                      {finding.plainLanguageExplanation ??
                        finding.criterionText}
                    </p>
                    <p className="text-sm">
                      <strong>{sectionCopy.labels[finding.state]}</strong>
                      {finding.state === "unknown" &&
                      finding.missingEvidence.length > 0
                        ? ` — ${formatTranslation(
                            copy.evidence.missingTemplate,
                            {
                              items: finding.missingEvidence.join("; "),
                            },
                          )}`
                        : null}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {finding.method === "deterministic" ? (
                        V4_COPY.deterministicFinding
                      ) : finding.reviewState?.startsWith("patient-") ||
                        finding.reviewState?.startsWith("caregiver-") ||
                        finding.reviewState?.startsWith("administrator-") ? (
                        <ReviewAuthorityLabel state={finding.reviewState} />
                      ) : finding.reviewState === "clinician-confirmed" ? (
                        V4_COPY.clinicianConfirmedFinding
                      ) : finding.reviewState === "clinician-rejected" ? (
                        V4_COPY.clinicianRejectedFinding
                      ) : (
                        V4_COPY.automaticUnconfirmedFinding
                      )}
                      {finding.rationale ? ` · ${finding.rationale}` : ""}
                    </p>
                    {finding.reviewState === "automatic-unconfirmed" &&
                    onReviewException ? (
                      <div className="flex gap-2 print:hidden">
                        <button
                          type="button"
                          className="min-h-11 rounded-md border px-3 py-2 text-xs"
                          onClick={() => onReviewException(finding, "reject")}
                        >
                          {V4_COPY.rejectFinding}
                        </button>
                        <button
                          type="button"
                          className="min-h-11 rounded-md border px-3 py-2 text-xs"
                          onClick={() => onReviewException(finding, "correct")}
                        >
                          {V4_COPY.correctFinding}
                        </button>
                      </div>
                    ) : null}
                    {concern ? (
                      <p className="flex gap-2 text-destructive text-sm">
                        <AlertTriangleIcon
                          className="mt-0.5 size-4 shrink-0"
                          aria-hidden
                        />
                        {concern}
                      </p>
                    ) : null}
                    <p className="text-muted-foreground text-xs">
                      {formatTranslation(copy.evidence.exactCriterionTemplate, {
                        criterion:
                          finding.registryCriterionText ??
                          finding.criterionText,
                      })}
                    </p>
                    {finding.patientEvidenceRefs.length === 0 ? (
                      <p className="text-muted-foreground text-xs">
                        {copy.evidence.noPatientEvidence}
                      </p>
                    ) : permittedEvidence.length > 0 ? (
                      <ul className="space-y-1 text-xs">
                        {permittedEvidence.map((item) => (
                          <li key={item.id}>
                            {formatTranslation(
                              copy.evidence.patientEvidenceTemplate,
                              {
                                value: item.value,
                                verification: item.verification,
                                date: item.observedAt,
                              },
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground text-xs">
                        {copy.evidence.restrictedEvidence}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </details>
        </>
      )}
    </section>
  );
}
