import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  InfoIcon,
  SearchIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type { TranslationDictionary } from "~/lib/i18n/types";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  CandidatePresentationPage,
  CriterionFinding,
  FindingState,
  PatientEvidence,
  ScreeningOutlookState,
} from "~/lib/trial-candidate-assessment/contracts";
import {
  buildPresentationCsv,
  buildPresentationShareText,
} from "~/lib/trial-results/client-export";
import type { TrialResultsExecutionState } from "~/lib/trial-results/execution";

export type { TrialResultsExecutionState } from "~/lib/trial-results/execution";

type ResultsCopy =
  TranslationDictionary["dashboard"]["trials"]["resultsExperience"];

const REGISTRY_FRESHNESS_OPTIONS = [
  "current",
  "aging",
  "stale",
  "unavailable",
  "superseded",
] as const;

const V4_COPY = {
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

function formatCopy(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function useResultsCopy(): ResultsCopy {
  return (
    useTranslations().dashboard?.trials?.resultsExperience ??
    en.dashboard.trials.resultsExperience
  );
}

function formatDistanceKm(distance: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "kilometer",
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(distance);
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("clipboard-unavailable");
}

export interface ClinicalTrialResultsExperienceProps {
  presentation: AssessmentPresentation;
  condition?: string | null;
  patientName?: string | null;
  executionState?: TrialResultsExecutionState;
  attempt?: number | null;
  priorSnapshot?: boolean;
  canRerun?: boolean;
  rerunCreatesCurrentAssessment?: boolean;
  onRerun?: () => void;
  headingLevel?: "h1" | "h2";
}

interface CandidateBrowseFilterState {
  query: string;
  recruitment: string;
  country: string;
  phase: string;
  freshness: string;
  criterionState: "all" | "clear" | "unresolved" | "conflicts";
  screeningOutlook: "all" | ScreeningOutlookState;
  maximumDistanceKm: string;
}

function buildCandidateBrowseUrl(input: {
  assessmentId: string;
  patientId: string;
  filters: CandidateBrowseFilterState;
  cursor?: string | null;
}): string {
  const { filters } = input;
  const parameters = new URLSearchParams({ pageSize: "10" });
  if (filters.query.trim()) parameters.set("query", filters.query.trim());
  if (filters.recruitment !== "all") {
    parameters.append("recruitmentStatus", filters.recruitment);
  }
  if (filters.country !== "all") parameters.append("country", filters.country);
  if (filters.phase !== "all") parameters.append("phase", filters.phase);
  if (filters.freshness !== "all") {
    parameters.append("freshness", filters.freshness);
  }
  if (filters.screeningOutlook !== "all") {
    parameters.append("screeningOutlook", filters.screeningOutlook);
  }
  if (filters.criterionState === "unresolved") {
    parameters.append("criterionState", "unknown");
  }
  if (filters.criterionState === "conflicts") {
    parameters.append("screeningOutlook", "known-conflict");
  }
  if (filters.maximumDistanceKm.trim()) {
    parameters.set("maximumDistanceKm", filters.maximumDistanceKm.trim());
  }
  if (input.cursor) parameters.set("cursor", input.cursor);
  return `/api/patients/${encodeURIComponent(input.patientId)}/trial-candidate-assessments/${encodeURIComponent(input.assessmentId)}/candidates?${parameters.toString()}`;
}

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

function candidateConcernSummaries(
  candidate: CandidatePresentation,
  copy: ResultsCopy,
): Array<{ id: string; text: string }> {
  const summaries = Array.from(new Set(candidate.conflicts)).map((text) => ({
    id: `conflict:${text}`,
    text,
  }));
  const exclusionCount = candidate.criterionFindings.filter(
    (finding) =>
      finding.criterionKind === "exclusion" && finding.state === "met",
  ).length;
  const inclusionCount = candidate.criterionFindings.filter(
    (finding) =>
      finding.criterionKind === "inclusion" && finding.state === "not_met",
  ).length;

  if (exclusionCount > 0) {
    summaries.push({
      id: "criteria:exclusion-met",
      text:
        exclusionCount === 1
          ? copy.evidence.exclusionConcernSummaryOne
          : formatCopy(copy.evidence.exclusionConcernSummaryMany, {
              count: exclusionCount,
            }),
    });
  }
  if (inclusionCount > 0) {
    summaries.push({
      id: "criteria:inclusion-not-met",
      text:
        inclusionCount === 1
          ? copy.evidence.inclusionConcernSummaryOne
          : formatCopy(copy.evidence.inclusionConcernSummaryMany, {
              count: inclusionCount,
            }),
    });
  }

  return summaries;
}

function candidateCountries(candidate: CandidatePresentation): string[] {
  return Array.from(
    new Set(
      candidate.sites
        .map((site) => site.country?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  );
}

function recruitmentStates(candidate: CandidatePresentation): string[] {
  return Array.from(
    new Set(candidate.sites.map((site) => site.status).filter(Boolean)),
  );
}

function criterionFilterMatches(
  candidate: CandidatePresentation,
  value: string,
): boolean {
  if (value === "all") return true;
  if (candidate.clinicalReviewWithheld) return value === "unresolved";
  if (value === "conflicts") return candidate.conflicts.length > 0;
  if (value === "unresolved") {
    return candidate.criterionFindings.some(
      (finding) => finding.state === "unknown",
    );
  }
  return (
    candidate.conflicts.length === 0 &&
    !candidate.criterionFindings.some((finding) => finding.state === "unknown")
  );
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

function FindingList({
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
            {formatCopy(sectionCopy.countsTemplate, counts)}
          </p>
          <details className="rounded-md border bg-background p-3">
            <summary className="min-h-11 cursor-pointer font-medium text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {formatCopy(copy.evidence.reviewAllTemplate, {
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
                        ? ` — ${formatCopy(copy.evidence.missingTemplate, {
                            items: finding.missingEvidence.join("; "),
                          })}`
                        : null}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {finding.method === "deterministic"
                        ? V4_COPY.deterministicFinding
                        : finding.reviewState === "clinician-confirmed"
                          ? V4_COPY.clinicianConfirmedFinding
                          : finding.reviewState === "clinician-rejected"
                            ? V4_COPY.clinicianRejectedFinding
                            : V4_COPY.automaticUnconfirmedFinding}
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
                      {formatCopy(copy.evidence.exactCriterionTemplate, {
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
                            {formatCopy(copy.evidence.patientEvidenceTemplate, {
                              value: item.value,
                              verification: item.verification,
                              date: item.observedAt,
                            })}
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

type ClinicalReviewValues = {
  reason: string;
  replacementState?: FindingState;
  priorEventId?: string;
  replacementKind?: string;
  replacementValue?: string;
};

function StructuredClinicalReviewDialog({
  open,
  title,
  correctionKind,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  title: string;
  correctionKind: "none" | "criterion" | "evidence";
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ClinicalReviewValues) => void;
}) {
  const [reason, setReason] = useState("");
  const [replacementState, setReplacementState] =
    useState<FindingState>("unknown");
  const [priorEventId, setPriorEventId] = useState("");
  const [replacementKind, setReplacementKind] = useState("");
  const [replacementValue, setReplacementValue] = useState("");
  const [showError, setShowError] = useState(false);
  useEffect(() => {
    if (!open) return;
    setReason("");
    setReplacementState("unknown");
    setPriorEventId("");
    setReplacementKind("");
    setReplacementValue("");
    setShowError(false);
  }, [open]);
  const submit = () => {
    const valid =
      reason.trim().length > 0 &&
      (correctionKind !== "criterion" || priorEventId.trim().length > 0) &&
      (correctionKind !== "evidence" ||
        (replacementKind.trim().length > 0 &&
          replacementValue.trim().length > 0));
    if (!valid) {
      setShowError(true);
      return;
    }
    onSubmit({
      reason: reason.trim(),
      ...(correctionKind === "criterion"
        ? { replacementState, priorEventId: priorEventId.trim() }
        : {}),
      ...(correctionKind === "evidence"
        ? {
            replacementKind: replacementKind.trim(),
            replacementValue: replacementValue.trim(),
          }
        : {}),
    });
    onOpenChange(false);
  };
  if (!open) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{V4_COPY.confirmReason}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="clinical-review-reason">
              {V4_COPY.reasonLabel}
            </Label>
            <Input
              id="clinical-review-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoFocus
            />
          </div>
          {correctionKind === "criterion" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="clinical-review-state">
                  {V4_COPY.replacementStateLabel}
                </Label>
                <select
                  id="clinical-review-state"
                  value={replacementState}
                  onChange={(event) =>
                    setReplacementState(event.target.value as FindingState)
                  }
                  className="min-h-11 w-full rounded-md border bg-background px-3"
                >
                  {/* i18n-scan-ignore-next-line -- governed criterion enum */}
                  <option value="met">met</option>
                  <option value="not_met">not_met</option>
                  {/* i18n-scan-ignore-next-line -- governed criterion enum */}
                  <option value="unknown">unknown</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="clinical-review-prior">
                  {V4_COPY.priorEventLabel}
                </Label>
                <Input
                  id="clinical-review-prior"
                  value={priorEventId}
                  onChange={(event) => setPriorEventId(event.target.value)}
                />
              </div>
            </>
          ) : null}
          {correctionKind === "evidence" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="clinical-review-kind">
                  {V4_COPY.replacementKindLabel}
                </Label>
                <Input
                  id="clinical-review-kind"
                  value={replacementKind}
                  onChange={(event) => setReplacementKind(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clinical-review-value">
                  {V4_COPY.replacementValueLabel}
                </Label>
                <Input
                  id="clinical-review-value"
                  value={replacementValue}
                  onChange={(event) => setReplacementValue(event.target.value)}
                />
              </div>
            </>
          ) : null}
          {showError ? (
            <p className="text-destructive text-sm" role="alert">
              {V4_COPY.required}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{V4_COPY.cancel}</Button>
          </DialogClose>
          <Button onClick={submit}>{V4_COPY.submit}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CandidateCard({
  candidate,
  rank,
  presentation,
  selected,
  onSelectedChange,
  onOpenDetails,
}: {
  candidate: CandidatePresentation;
  rank: number;
  presentation: AssessmentPresentation;
  selected: boolean;
  onSelectedChange: (selected: boolean) => void;
  onOpenDetails: () => void;
}) {
  const copy = useResultsCopy();
  const { language } = useI18n();
  const threeAnswerCopy = copy.threeAnswer;
  const headingId = `candidate-${candidate.id}-title`;
  const score =
    candidate.relevanceScore === null
      ? null
      : Math.max(0, Math.min(100, Math.round(candidate.relevanceScore)));
  const locations = candidateCountries(candidate);
  const statuses = recruitmentStates(candidate);
  const displayedStatus =
    candidate.summaryOnly && statuses.length > 1
      ? V4_COPY.statusVariesByLocation
      : statuses.join(", ") || copy.metadata.recruitmentUnavailable;
  const concerns = candidateConcernSummaries(candidate, copy);
  const [criterionReviewStatus, setCriterionReviewStatus] = useState<
    string | null
  >(null);
  const [criterionReviewDraft, setCriterionReviewDraft] = useState<{
    finding: CriterionFinding | null;
    decision: "confirm" | "reject" | "correct";
  } | null>(null);
  const automaticFindingCount = candidate.criterionFindings.filter(
    (finding) => finding.reviewState === "automatic-unconfirmed",
  ).length;
  const screeningOutlook = candidate.screeningOutlook;
  const threeAnswers = Boolean(
    candidate.clinicalRelevance &&
      screeningOutlook &&
      candidate.recruitingSiteProximity,
  );

  async function submitCriterionReview(
    exceptions: Array<{
      criterionId: string;
      decision: "reject" | "correct";
      reason: string;
      replacementState?: FindingState;
      priorEventId?: string;
    }>,
    reason: string,
  ) {
    const registry = presentation.sensitiveEvidence?.registryVersions.find(
      (version) => version.id === candidate.registryVersionId,
    );
    const patientManifestDigest =
      presentation.sensitiveEvidence?.patientManifestDigest;
    if (!registry || !patientManifestDigest) return;
    setCriterionReviewStatus("saving");
    const response = await fetch(
      `/api/patients/${encodeURIComponent(presentation.patientId)}/trial-candidate-assessments/${encodeURIComponent(presentation.assessmentId)}/criterion-reviews`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({
          candidateId: candidate.id,
          reason,
          registryDigest: registry.payloadDigest,
          patientManifestDigest,
          exceptions,
        }),
      },
    );
    setCriterionReviewStatus(response.ok ? "saved" : "failed");
  }

  function confirmAutomaticFindings() {
    setCriterionReviewDraft({ finding: null, decision: "confirm" });
  }

  function reviewAutomaticException(
    finding: CriterionFinding,
    decision: "reject" | "correct",
  ) {
    setCriterionReviewDraft({ finding, decision });
  }

  return (
    <article
      aria-label={formatCopy(threeAnswerCopy.candidateLabelTemplate, {
        rank: candidate.canonicalRank ?? rank,
        title: candidate.title,
        identifier: candidate.nctId,
      })}
      className="print-avoid-break min-w-0 rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:p-5"
    >
      <header className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-muted-foreground text-sm">
            {formatCopy(copy.rankTemplate, { rank })}
          </p>
          <h3 id={headingId} className="break-words font-semibold text-xl">
            {candidate.title}
          </h3>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {candidate.sourceUrl ? (
              <a
                href={candidate.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 font-medium text-link underline-offset-4 hover:underline"
                dir="ltr"
              >
                {candidate.nctId}
                <ExternalLinkIcon className="size-3" aria-hidden />
              </a>
            ) : (
              <span>{candidate.nctId}</span>
            )}
            <span>{displayedStatus}</span>
            <span>
              {candidate.phases.join(", ") || copy.metadata.phaseUnavailable}
            </span>
            <span>
              {locations.join(", ") || copy.metadata.locationUnavailable}
            </span>
          </div>
        </div>
        {!candidate.summaryOnly && !threeAnswers ? (
          <div className="shrink-0 rounded-lg border bg-muted/30 p-3 sm:w-56">
            <p className="font-semibold text-sm">
              {score === null
                ? // i18n-scan-ignore-next-line -- v3 governed staging terminology
                  "Review Priority"
                : copy.score.label}
            </p>
            {score === null ? (
              <>
                <p className="mt-1 font-bold text-lg capitalize">
                  {candidate.reviewTier?.replaceAll("-", " ") ?? "unavailable"}
                </p>
                <p className="mt-1 text-muted-foreground text-xs">
                  {candidate.tierReasons.join("; ")}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 font-bold text-2xl" dir="ltr">
                  {formatCopy(copy.score.valueTemplate, { score })}
                </p>
                <p className="mt-1 text-muted-foreground text-xs">
                  {copy.score.explanation}
                </p>
              </>
            )}
          </div>
        ) : null}
      </header>

      {candidate.patientSummary ||
      candidate.briefSummary ||
      candidate.sponsor ||
      candidate.interventions.length > 0 ? (
        <section className="mt-4 rounded-lg border bg-muted/20 p-3 text-sm">
          {candidate.summaryOnly ? (
            <p className="line-clamp-3">
              {candidate.patientSummary?.studyIntent}
            </p>
          ) : candidate.briefSummary ? (
            <p>{candidate.briefSummary}</p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
            {candidate.sponsor || candidate.patientSummary?.sponsor ? (
              <p>
                <strong>{copy.details.sponsor}:</strong>{" "}
                {candidate.patientSummary?.sponsor ?? candidate.sponsor}
              </p>
            ) : null}
            {candidate.interventions.length > 0 || candidate.summaryOnly ? (
              <p>
                <strong>{copy.details.interventions}:</strong>{" "}
                {candidate.summaryOnly
                  ? candidate.patientSummary?.intervention
                  : candidate.interventions
                      .map((intervention) => intervention.sourceName)
                      .join(", ")}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {candidate.summaryOnly && candidate.patientSummary ? (
        <section
          className="mt-4 space-y-3 rounded-xl border border-border bg-muted/15 p-4 text-sm"
          aria-label={V4_COPY.summaryLabel}
        >
          <div className="flex items-start gap-3">
            <InfoIcon
              className="mt-0.5 size-5 shrink-0 text-amber-500"
              aria-hidden
            />
            <div>
              <h4 className="font-semibold text-base">
                {candidate.patientSummary.supportedCount === 0 &&
                candidate.patientSummary.possibleExclusionCount === 0 &&
                candidate.patientSummary.questionsCount > 0
                  ? V4_COPY.assessmentInconclusive
                  : V4_COPY.assessmentHeading}
              </h4>
              <p className="mt-1 text-muted-foreground">
                {candidate.patientSummary.supportedCount === 0 &&
                candidate.patientSummary.possibleExclusionCount === 0 &&
                candidate.patientSummary.questionsCount > 0
                  ? formatCopy(V4_COPY.inconclusiveExplanationTemplate, {
                      questions: candidate.patientSummary.questionsCount,
                    })
                  : formatCopy(V4_COPY.mixedExplanationTemplate, {
                      supported: candidate.patientSummary.supportedCount,
                      concerns: candidate.patientSummary.possibleExclusionCount,
                      questions: candidate.patientSummary.questionsCount,
                    })}
              </p>
            </div>
          </div>
          {candidate.patientSummary.supportedCount > 0 ||
          candidate.patientSummary.possibleExclusionCount > 0 ? (
            <dl className="flex flex-wrap gap-2">
              {[
                candidate.patientSummary.supportedCount > 0
                  ? {
                      label: V4_COPY.supportedFindings,
                      value: candidate.patientSummary.supportedCount,
                    }
                  : null,
                candidate.patientSummary.possibleExclusionCount > 0
                  ? {
                      label: V4_COPY.possibleExclusions,
                      value: candidate.patientSummary.possibleExclusionCount,
                    }
                  : null,
              ].map((item) =>
                item ? (
                  <div
                    key={item.label}
                    className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5"
                  >
                    <dt>{item.label}</dt>
                    <dd className="font-bold">{item.value}</dd>
                  </div>
                ) : null,
              )}
            </dl>
          ) : null}
          <details className="rounded-lg border bg-card px-3 py-2">
            <summary className="min-h-11 cursor-pointer py-2 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {V4_COPY.reviewQuestionsHeading}
            </summary>
            <ol className="mt-1 list-decimal space-y-2 border-t py-3 ps-5">
              {candidate.patientSummary.reviewQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ol>
          </details>
          <div className="flex flex-col gap-1 border-t pt-3 text-muted-foreground text-xs sm:flex-row sm:justify-between">
            <p>{V4_COPY.clinicalDetailNote}</p>
            <p>{V4_COPY.safetyStatement}</p>
          </div>
        </section>
      ) : null}

      {threeAnswers ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <section
            aria-labelledby={`${candidate.id}-clinical-relevance`}
            className="rounded-lg border bg-muted/15 p-4"
          >
            <h4
              id={`${candidate.id}-clinical-relevance`}
              className="font-semibold text-sm"
            >
              {threeAnswerCopy.whyHeading}
            </h4>
            <p className="mt-2 text-sm">
              {candidate.clinicalRelevance?.summary}
            </p>
            <p className="mt-2 text-muted-foreground text-xs">
              {candidate.clinicalRelevance?.strength.replaceAll("-", " ")}
            </p>
          </section>
          <section
            aria-labelledby={`${candidate.id}-screening-outlook`}
            className="rounded-lg border bg-muted/15 p-4"
          >
            <h4
              id={`${candidate.id}-screening-outlook`}
              className="font-semibold text-sm"
            >
              {threeAnswerCopy.outlookHeading}
            </h4>
            <p className="mt-2 font-semibold text-base">
              {screeningOutlook?.label}
            </p>
            {screeningOutlook?.reasons[0] ? (
              <p className="mt-2 text-sm">{screeningOutlook.reasons[0]}</p>
            ) : null}
            <details className="mt-2 border-t pt-1">
              <summary className="min-h-11 cursor-pointer py-3 font-medium text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                {threeAnswerCopy.reviewDetails}
              </summary>
              <div className="space-y-3 pb-1">
                {screeningOutlook && screeningOutlook.reasons.length > 1 ? (
                  <ul className="list-disc space-y-1 ps-5 text-sm">
                    {screeningOutlook.reasons.slice(1).map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                ) : null}
                <div>
                  <p className="font-medium text-xs">
                    {threeAnswerCopy.confirmationHeading}
                  </p>
                  {screeningOutlook?.confirmationNeeds.length ? (
                    <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">
                      {screeningOutlook.confirmationNeeds.map((need) => (
                        <li key={need}>{need}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-muted-foreground text-sm">
                      {threeAnswerCopy.noConfirmation}
                    </p>
                  )}
                </div>
              </div>
            </details>
          </section>
          <section
            aria-labelledby={`${candidate.id}-site-proximity`}
            className="rounded-lg border bg-muted/15 p-4"
          >
            <h4
              id={`${candidate.id}-site-proximity`}
              className="font-semibold text-sm"
            >
              {threeAnswerCopy.siteHeading}
            </h4>
            {candidate.recruitingSiteProximity?.status === "definitive" ? (
              <>
                <p className="mt-2 font-semibold text-base">
                  {candidate.recruitingSiteProximity.siteName}
                </p>
                <p className="text-sm">
                  {[
                    candidate.recruitingSiteProximity.city,
                    candidate.recruitingSiteProximity.region,
                    candidate.recruitingSiteProximity.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="mt-2 text-sm" dir="ltr">
                  {formatCopy(threeAnswerCopy.distanceTemplate, {
                    distance:
                      candidate.recruitingSiteProximity.distanceKm === undefined
                        ? ""
                        : formatDistanceKm(
                            candidate.recruitingSiteProximity.distanceKm,
                            language,
                          ),
                    kind: threeAnswerCopy.straightLine,
                  })}
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 font-semibold text-base">
                  {threeAnswerCopy.siteUnavailable}
                </p>
                <p className="mt-1 text-sm">
                  {candidate.recruitingSiteProximity?.limitation}
                </p>
              </>
            )}
            <dl className="mt-3 space-y-1 text-muted-foreground text-xs">
              <div>
                <dt className="inline">
                  {threeAnswerCopy.locationPrecision}:{" "}
                </dt>
                <dd className="inline">
                  {candidate.recruitingSiteProximity?.originPrecision}
                </dd>
              </div>
              <div>
                <dt className="inline">{threeAnswerCopy.sourceUpdated}: </dt>
                <dd className="inline">
                  {candidate.recruitingSiteProximity?.sourceUpdatedAt?.slice(
                    0,
                    10,
                  ) ?? "unavailable"}
                </dd>
              </div>
              <div>
                <dt className="inline">
                  {threeAnswerCopy.remoteParticipation}:{" "}
                </dt>
                <dd className="inline">
                  {candidate.recruitingSiteProximity?.remoteParticipation}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-muted-foreground text-xs">
              {candidate.recruitingSiteProximity?.warning}
            </p>
          </section>
        </div>
      ) : null}

      {!candidate.summaryOnly && !threeAnswers ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <section aria-labelledby={`${candidate.id}-relevant`}>
            <h4
              id={`${candidate.id}-relevant`}
              className="font-semibold text-sm"
            >
              {copy.evidence.why}
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {candidate.tierReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby={`${candidate.id}-concern`}>
            <h4
              id={`${candidate.id}-concern`}
              className="font-semibold text-sm"
            >
              {copy.evidence.concern}
            </h4>
            {concerns.length > 0 ? (
              <ul className="mt-2 space-y-1 text-sm">
                {concerns.map((concern) => (
                  <li key={concern.id} className="flex gap-2">
                    <AlertTriangleIcon
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                      aria-hidden
                    />
                    {concern.text}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground text-sm">
                {copy.evidence.noConflict}
              </p>
            )}
          </section>
          <section aria-labelledby={`${candidate.id}-confirm`}>
            <h4
              id={`${candidate.id}-confirm`}
              className="font-semibold text-sm"
            >
              {copy.evidence.confirmation}
            </h4>
            {candidate.unknowns.length > 0 ||
            candidate.clinicalReviewWithheld ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {(candidate.unknowns.length > 0
                  ? candidate.unknowns
                  : candidate.tierReasons
                ).map((unknown) => (
                  <li key={unknown}>{unknown}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground text-sm">
                {copy.evidence.noneRecorded}
              </p>
            )}
          </section>
        </div>
      ) : null}

      {!candidate.summaryOnly ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <FindingList
            candidate={candidate}
            kind="inclusion"
            presentation={presentation}
            onReviewException={reviewAutomaticException}
          />
          {candidate.criterionFindings.some(
            (finding) => finding.criterionKind === "unspecified",
          ) ? (
            <FindingList
              candidate={candidate}
              kind="unspecified"
              presentation={presentation}
              onReviewException={reviewAutomaticException}
            />
          ) : null}
          <FindingList
            candidate={candidate}
            kind="exclusion"
            presentation={presentation}
            onReviewException={reviewAutomaticException}
          />
        </div>
      ) : null}

      <footer className="mt-5 flex flex-col gap-3 border-t pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground">
          {!candidate.summaryOnly ? (
            threeAnswers ? (
              <details>
                <summary className="min-h-11 cursor-pointer py-2 font-medium">
                  {threeAnswerCopy.orderingHeading}
                </summary>
                <ul className="list-disc space-y-1 ps-5">
                  {candidate.rankingReasons?.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </details>
            ) : (
              <p>
                {formatCopy(copy.metadata.reviewTierTemplate, {
                  tier:
                    candidate.reviewTier?.replaceAll("-", " ") ?? "unavailable",
                })}
              </p>
            )
          ) : null}
          <p>
            {candidate.summaryOnly
              ? `${V4_COPY.registryInformation}: ${candidate.freshness === "current" ? candidate.freshness : V4_COPY.registryMayBeOutdated}`
              : formatCopy(copy.metadata.freshnessTemplate, {
                  freshness: candidate.freshness,
                })}
            {candidate.registryUpdatedAt
              ? ` · ${candidate.registryUpdatedAt.slice(0, 10)}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          {presentation.actions.includes("append-review-disposition") &&
          automaticFindingCount > 0 ? (
            <button
              type="button"
              className="min-h-11 rounded-md border px-3 py-2 font-medium"
              onClick={confirmAutomaticFindings}
            >
              {formatCopy(V4_COPY.confirmAllTemplate, {
                count: automaticFindingCount,
              })}
            </button>
          ) : null}
          {criterionReviewStatus ? (
            <span role="status" className="self-center text-xs">
              {formatCopy(V4_COPY.reviewStatusTemplate, {
                status: criterionReviewStatus,
              })}
            </span>
          ) : null}
          {presentation.actions.includes("shortlist-candidate") ? (
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-2">
              <input
                type="checkbox"
                checked={selected}
                onChange={(event) => onSelectedChange(event.target.checked)}
              />
              {copy.shortlist}
            </label>
          ) : null}
          <button
            type="button"
            className="min-h-11 rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={onOpenDetails}
          >
            {copy.details.open}
          </button>
        </div>
      </footer>
      <StructuredClinicalReviewDialog
        open={criterionReviewDraft !== null}
        title={
          criterionReviewDraft?.decision === "confirm"
            ? V4_COPY.confirmReason
            : formatCopy(V4_COPY.exceptionReasonTemplate, {
                decision: criterionReviewDraft?.decision ?? "review",
              })
        }
        correctionKind={
          criterionReviewDraft?.decision === "correct" ? "criterion" : "none"
        }
        onOpenChange={(open) => {
          if (!open) setCriterionReviewDraft(null);
        }}
        onSubmit={(values) => {
          const draft = criterionReviewDraft;
          if (!draft) return;
          if (!draft.finding || draft.decision === "confirm") {
            void submitCriterionReview([], values.reason);
            return;
          }
          void submitCriterionReview(
            [
              {
                criterionId: draft.finding.criterionId,
                decision: draft.decision,
                reason: values.reason,
                ...(draft.decision === "correct"
                  ? {
                      replacementState: values.replacementState,
                      priorEventId: values.priorEventId,
                    }
                  : {}),
              },
            ],
            values.reason,
          );
        }}
      />
    </article>
  );
}
export function ClinicalTrialResultsExperience({
  presentation,
  condition,
  patientName,
  executionState = "complete",
  attempt,
  priorSnapshot = false,
  canRerun = false,
  rerunCreatesCurrentAssessment = false,
  onRerun,
  headingLevel = "h1",
}: ClinicalTrialResultsExperienceProps) {
  const copy = useResultsCopy();
  const { language } = useI18n();
  const threeAnswerCopy = copy.threeAnswer;
  const [serverPage, setServerPage] =
    useState<CandidatePresentationPage | null>(null);
  const candidates = serverPage?.items ?? presentation.candidatePage.items;
  const threeAnswerAssessment =
    presentation.contractVersion === "trial-candidate-assessment/5";
  const portfolioIds = useMemo(
    () => new Set(presentation.portfolio.map((candidate) => candidate.id)),
    [presentation.portfolio],
  );
  const [query, setQuery] = useState("");
  const [recruitment, setRecruitment] = useState("all");
  const [country, setCountry] = useState("all");
  const [phase, setPhase] = useState("all");
  const [freshness, setFreshness] = useState("all");
  const [criterionState, setCriterionState] =
    useState<CandidateBrowseFilterState["criterionState"]>("all");
  const [screeningOutlook, setScreeningOutlook] =
    useState<CandidateBrowseFilterState["screeningOutlook"]>("all");
  const [maximumDistanceKm, setMaximumDistanceKm] = useState("");
  const [browseState, setBrowseState] = useState<"idle" | "loading" | "failed">(
    "idle",
  );
  const [shortlist, setShortlist] = useState<Set<string>>(() => new Set());
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [evidenceReviewStatus, setEvidenceReviewStatus] = useState<
    string | null
  >(null);
  const [evidenceReviewDraft, setEvidenceReviewDraft] = useState<{
    fact: PatientEvidence;
    decision: "verify" | "reject" | "correct";
  } | null>(null);
  const [detailCandidate, setDetailCandidate] =
    useState<CandidatePresentation | null>(null);
  const detailReturnFocusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!presentation.assessmentId) return;
    setShortlist(new Set());
    setServerPage(null);
    setDetailCandidate(null);
  }, [presentation.assessmentId]);
  const serverFiltersActive = Boolean(
    query.trim() ||
      recruitment !== "all" ||
      country !== "all" ||
      phase !== "all" ||
      freshness !== "all" ||
      criterionState !== "all" ||
      screeningOutlook !== "all" ||
      maximumDistanceKm.trim(),
  );

  useEffect(() => {
    if (!threeAnswerAssessment || !serverFiltersActive) {
      setServerPage(null);
      setBrowseState("idle");
      return;
    }
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setBrowseState("loading");
      try {
        const response = await fetch(
          buildCandidateBrowseUrl({
            assessmentId: presentation.assessmentId,
            patientId: presentation.patientId,
            filters: {
              query,
              recruitment,
              country,
              phase,
              freshness,
              criterionState,
              screeningOutlook,
              maximumDistanceKm,
            },
          }),
          {
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
        );
        if (!response.ok) throw new Error("candidate-page-load-failed");
        setServerPage((await response.json()) as CandidatePresentationPage);
        setBrowseState("idle");
      } catch {
        if (!controller.signal.aborted) {
          setBrowseState("failed");
        }
      }
    }, 200);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [
    country,
    criterionState,
    freshness,
    maximumDistanceKm,
    phase,
    presentation.assessmentId,
    presentation.patientId,
    query,
    recruitment,
    screeningOutlook,
    serverFiltersActive,
    threeAnswerAssessment,
  ]);

  const options = useMemo(
    () => ({
      recruitment: Array.from(
        new Set(candidates.flatMap(recruitmentStates)),
      ).sort(),
      countries: Array.from(
        new Set(candidates.flatMap(candidateCountries)),
      ).sort(),
      phases: Array.from(
        new Set(candidates.flatMap((candidate) => candidate.phases)),
      ).sort(),
    }),
    [candidates],
  );
  const filteredCandidates = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return candidates.filter((candidate) => {
      const searchMatches =
        !normalizedQuery ||
        candidate.title.toLocaleLowerCase().includes(normalizedQuery) ||
        candidate.nctId.toLocaleLowerCase().includes(normalizedQuery);
      return (
        (!threeAnswerAssessment || !portfolioIds.has(candidate.id)) &&
        searchMatches &&
        (recruitment === "all" ||
          recruitmentStates(candidate).includes(recruitment)) &&
        (country === "all" ||
          candidateCountries(candidate).includes(country)) &&
        (phase === "all" || candidate.phases.includes(phase)) &&
        (freshness === "all" || candidate.freshness === freshness) &&
        criterionFilterMatches(candidate, criterionState)
      );
    });
  }, [
    candidates,
    country,
    criterionState,
    freshness,
    phase,
    portfolioIds,
    query,
    recruitment,
    threeAnswerAssessment,
  ]);
  const hasResults = candidates.length > 0;
  const hasCompletedAssessment =
    presentation.lifecycle !== "legacy" || hasResults;
  const historical = presentation.lifecycle === "legacy" && hasResults;
  const useClientDiscussionPacket =
    historical ||
    presentation.actions.includes("create-client-discussion-packet");
  const displayedExecutionState =
    !hasCompletedAssessment && executionState === "complete"
      ? "waiting"
      : executionState;
  const exportUrl = `/api/patients/${encodeURIComponent(presentation.patientId)}/trial-candidate-assessments/${encodeURIComponent(presentation.assessmentId)}/export`;
  const canonicalExportUrl = (format: string) => {
    const parameters = new URLSearchParams({ format });
    for (const candidateId of shortlist) {
      parameters.append("candidate", candidateId);
    }
    return `${exportUrl}?${parameters.toString()}`;
  };

  function resetFilters() {
    setQuery("");
    setRecruitment("all");
    setCountry("all");
    setPhase("all");
    setFreshness("all");
    setCriterionState("all");
    setScreeningOutlook("all");
    setMaximumDistanceKm("");
    setServerPage(null);
  }

  async function loadMoreCandidates() {
    const cursor =
      serverPage?.nextCursor ?? presentation.candidatePage.nextCursor;
    if (!cursor) return;
    setBrowseState("loading");
    try {
      const response = await fetch(
        buildCandidateBrowseUrl({
          assessmentId: presentation.assessmentId,
          patientId: presentation.patientId,
          filters: {
            query,
            recruitment,
            country,
            phase,
            freshness,
            criterionState,
            screeningOutlook,
            maximumDistanceKm,
          },
          cursor,
        }),
        {
          headers: { Accept: "application/json" },
        },
      );
      if (!response.ok) throw new Error("candidate-page-load-failed");
      const next = (await response.json()) as CandidatePresentationPage;
      setServerPage((current) => ({
        items: [
          ...(current?.items ?? presentation.candidatePage.items),
          ...next.items.filter(
            (candidate) =>
              !(current?.items ?? presentation.candidatePage.items).some(
                (existing) => existing.id === candidate.id,
              ),
          ),
        ],
        total: next.total,
        nextCursor: next.nextCursor,
      }));
      setBrowseState("idle");
    } catch {
      setBrowseState("failed");
    }
  }

  async function reviewEvidence(
    fact: PatientEvidence,
    decision: "verify" | "reject" | "correct",
    values: ClinicalReviewValues,
  ) {
    if (!fact.sourceDigest) return;
    setEvidenceReviewStatus("saving");
    const response = await fetch(
      `/api/patients/${encodeURIComponent(presentation.patientId)}/trial-candidate-assessments/${encodeURIComponent(presentation.assessmentId)}/evidence-reviews`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: crypto.randomUUID(),
          evidenceId: fact.id,
          sourceDigest: fact.sourceDigest,
          decision,
          reason: values.reason,
          ...(fact.review ? { priorEventId: fact.review.eventId } : {}),
          ...(values.replacementKind
            ? { replacementKind: values.replacementKind }
            : {}),
          ...(values.replacementValue
            ? { replacementValue: values.replacementValue }
            : {}),
        }),
      },
    );
    setEvidenceReviewStatus(response.ok ? "saved" : "failed");
  }

  function downloadLegacyCsv() {
    const blob = new Blob([buildPresentationCsv(presentation, shortlist)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "clinical-trial-candidates.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }
  async function copyShortlist() {
    try {
      await copyText(buildPresentationShareText(presentation, shortlist));
      setShareStatus(copy.exports.copied);
    } catch {
      setShareStatus(copy.exports.copyFailed);
    }
  }
  const Heading = headingLevel;
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-5 px-3 py-4 sm:px-6">
      <header className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-medium text-link text-sm">{copy.eyebrow}</p>
            <Heading className="font-bold text-2xl sm:text-3xl">
              {condition
                ? formatCopy(copy.conditionTitleTemplate, { condition })
                : copy.title}
            </Heading>
            {patientName ? (
              <p className="mt-1 font-medium text-sm">
                {formatCopy(copy.patientContextTemplate, {
                  patient: patientName,
                })}
              </p>
            ) : null}
            <p className="mt-1 text-muted-foreground text-sm">
              {hasCompletedAssessment
                ? formatCopy(copy.snapshotTemplate, {
                    id: presentation.snapshotId,
                    date: presentation.snapshotCreatedAt.slice(0, 10),
                  })
                : copy.noCompletedSnapshot}
            </p>
          </div>
          {canRerun ? (
            <button
              type="button"
              onClick={onRerun}
              className="min-h-11 rounded-md border px-4 py-2 font-medium print:hidden"
            >
              {!hasCompletedAssessment
                ? copy.runAssessment
                : historical
                  ? rerunCreatesCurrentAssessment
                    ? copy.runCurrentAssessment
                    : copy.refreshTrialResults
                  : copy.reassess}
            </button>
          ) : null}
        </div>

        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-md border bg-muted/30 p-3 text-sm"
        >
          {displayedExecutionState === "needs-attention" ? (
            <AlertTriangleIcon
              className="mt-0.5 size-4 shrink-0 text-destructive"
              aria-hidden
            />
          ) : displayedExecutionState === "complete" ? (
            <CheckCircle2Icon
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden
            />
          ) : (
            <InfoIcon
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden
            />
          )}
          <div>
            <strong>
              {displayedExecutionState === "needs-attention"
                ? copy.execution.needsAttention
                : copy.execution[displayedExecutionState]}
            </strong>
            {displayedExecutionState === "retrying" && attempt
              ? ` · ${formatCopy(copy.execution.attemptTemplate, { attempt })}`
              : null}
            {priorSnapshot ? (
              <p>
                {formatCopy(copy.execution.priorSnapshotTemplate, {
                  date: presentation.snapshotCreatedAt.slice(0, 10),
                })}
              </p>
            ) : null}
            {displayedExecutionState === "needs-attention" ? (
              <p>
                {presentation.candidatePage.items.length > 0
                  ? copy.execution.failedWithPrior
                  : copy.execution.failedWithoutPrior}
              </p>
            ) : null}
          </div>
        </div>

        {historical ? (
          <p
            role="note"
            className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm"
          >
            {copy.legacyWarning}
          </p>
        ) : null}
        <p role="note" className="rounded-md border p-3 text-sm">
          {presentation.safetyNotice}
        </p>
        {language !== "en" &&
        [
          "trial-candidate-assessment/4",
          "trial-candidate-assessment/5",
        ].includes(presentation.contractVersion) ? (
          <p
            role="note"
            className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm"
          >
            {threeAnswerCopy.englishFallbackNotice}
          </p>
        ) : null}
      </header>

      {hasResults ? (
        <section
          aria-label={copy.filters.regionLabel}
          className="space-y-3 rounded-lg border p-3 sm:p-4 print:hidden"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="lg:col-span-2">
              <span className="text-sm">{copy.filters.search}</span>
              <span className="relative mt-1 block">
                <SearchIcon
                  className="absolute start-3 top-3 size-4 text-muted-foreground"
                  aria-hidden
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="min-h-11 w-full rounded-md border bg-background py-2 ps-9 pe-3"
                />
              </span>
            </label>
            {[
              [
                copy.filters.recruitment,
                recruitment,
                setRecruitment,
                options.recruitment,
              ],
              [copy.filters.country, country, setCountry, options.countries],
              [copy.filters.phase, phase, setPhase, options.phases],
            ].map(([label, value, setter, values]) => (
              <label key={label as string}>
                <span className="text-sm">{label as string}</span>
                <select
                  value={value as string}
                  onChange={(event) =>
                    (setter as (value: string) => void)(event.target.value)
                  }
                  className="mt-1 min-h-11 w-full rounded-md border bg-background p-2"
                >
                  <option value="all">{copy.filters.all}</option>
                  {(values as string[]).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-wrap gap-3">
              <label>
                <span className="text-sm">{copy.filters.criterionState}</span>
                <select
                  value={criterionState}
                  onChange={(event) =>
                    setCriterionState(
                      event.target
                        .value as CandidateBrowseFilterState["criterionState"],
                    )
                  }
                  className="mt-1 min-h-11 w-full rounded-md border bg-background p-2 sm:w-56"
                >
                  <option value="all">{copy.filters.allCriterionStates}</option>
                  <option value="clear">{copy.filters.noKnownConflicts}</option>
                  <option value="unresolved">{copy.filters.unresolved}</option>
                  <option value="conflicts">
                    {copy.filters.verifiedConflicts}
                  </option>
                </select>
              </label>
              {threeAnswerAssessment ? (
                <>
                  <label>
                    <span className="text-sm">
                      {threeAnswerCopy.outlookHeading}
                    </span>
                    <select
                      value={screeningOutlook}
                      onChange={(event) =>
                        setScreeningOutlook(
                          event.target
                            .value as CandidateBrowseFilterState["screeningOutlook"],
                        )
                      }
                      className="mt-1 min-h-11 w-full rounded-md border bg-background p-2 sm:w-64"
                    >
                      <option value="all">{threeAnswerCopy.allOutlooks}</option>
                      <option value="strong-apparent-fit">
                        {threeAnswerCopy.strongApparentFit}
                      </option>
                      <option value="possible-fit-confirmation-needed">
                        {threeAnswerCopy.possibleFit}
                      </option>
                      <option value="known-conflict">
                        {threeAnswerCopy.knownConflict}
                      </option>
                    </select>
                  </label>
                  <label>
                    <span className="text-sm">{threeAnswerCopy.freshness}</span>
                    <select
                      value={freshness}
                      onChange={(event) => setFreshness(event.target.value)}
                      className="mt-1 min-h-11 w-full rounded-md border bg-background p-2 sm:w-48"
                    >
                      <option value="all">
                        {threeAnswerCopy.allFreshness}
                      </option>
                      {REGISTRY_FRESHNESS_OPTIONS.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="text-sm">
                      {threeAnswerCopy.maximumDistance}
                    </span>
                    <input
                      type="number"
                      min="0"
                      inputMode="decimal"
                      value={maximumDistanceKm}
                      onChange={(event) =>
                        setMaximumDistanceKm(event.target.value)
                      }
                      className="mt-1 min-h-11 w-full rounded-md border bg-background p-2 sm:w-48"
                    />
                  </label>
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p aria-live="polite" className="text-muted-foreground text-sm">
                {formatCopy(copy.filters.countTemplate, {
                  filtered: filteredCandidates.length,
                  total: serverPage?.total ?? presentation.candidatePage.total,
                  shortlisted: shortlist.size,
                })}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-11 rounded-md border px-3 py-2"
              >
                {copy.filters.reset}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {hasResults &&
      (presentation.actions.includes("create-discussion-packet") ||
        useClientDiscussionPacket) ? (
        <nav
          aria-label={copy.exports.label}
          className="flex flex-wrap gap-2 print:hidden"
        >
          {useClientDiscussionPacket ? (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-11 rounded-md border px-3 py-2"
              >
                {copy.exports.print}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-11 rounded-md border px-3 py-2"
              >
                {copy.exports.pdf}
              </button>
              <button
                type="button"
                onClick={downloadLegacyCsv}
                className="min-h-11 rounded-md border px-3 py-2"
              >
                {copy.exports.csv}
              </button>
            </>
          ) : (
            [
              { label: copy.exports.print, format: "print" },
              { label: copy.exports.pdf, format: "pdf" },
              { label: copy.exports.csv, format: "csv" },
            ].map(({ label, format }) => (
              <a
                key={format}
                href={canonicalExportUrl(format)}
                className="inline-flex min-h-11 items-center rounded-md border px-3 py-2"
              >
                {label}
              </a>
            ))
          )}
          {shortlist.size > 0 ? (
            <a
              href={`mailto:?subject=${encodeURIComponent("Clinical Trial Candidates")}&body=${encodeURIComponent(buildPresentationShareText(presentation, shortlist))}`}
              className="inline-flex min-h-11 items-center rounded-md border px-3 py-2"
            >
              {copy.exports.email}
            </a>
          ) : null}
          {shortlist.size > 0 ? (
            <button
              type="button"
              onClick={copyShortlist}
              className="min-h-11 rounded-md border px-3 py-2"
            >
              {formatCopy(copy.exports.copyShortlist, {
                count: shortlist.size,
              })}
            </button>
          ) : null}
          {shareStatus ? (
            <span
              role="status"
              aria-live="polite"
              className="self-center text-sm"
            >
              {shareStatus}
            </span>
          ) : null}
        </nav>
      ) : null}

      {threeAnswerAssessment && presentation.portfolio.length > 0 ? (
        <section aria-labelledby="review-portfolio-title" className="space-y-4">
          <div>
            <h2 id="review-portfolio-title" className="font-semibold text-xl">
              {threeAnswerCopy.portfolioHeading}
            </h2>
            <p className="mt-1 text-muted-foreground text-sm">
              {threeAnswerCopy.portfolioDescription}
            </p>
          </div>
          <ol className="space-y-4">
            {presentation.portfolio.map((candidate) => (
              <li key={candidate.id}>
                <CandidateCard
                  candidate={candidate}
                  rank={candidate.canonicalRank ?? 1}
                  presentation={presentation}
                  selected={shortlist.has(candidate.id)}
                  onSelectedChange={(selected) => {
                    setShortlist((current) => {
                      const next = new Set(current);
                      if (selected) next.add(candidate.id);
                      else next.delete(candidate.id);
                      return next;
                    });
                  }}
                  onOpenDetails={() => {
                    detailReturnFocusRef.current =
                      document.activeElement instanceof HTMLElement
                        ? document.activeElement
                        : null;
                    setDetailCandidate(candidate);
                  }}
                />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="ranked-candidates-title" className="space-y-4">
        <h2 id="ranked-candidates-title" className="font-semibold text-xl">
          {threeAnswerAssessment
            ? threeAnswerCopy.completeHeading
            : copy.rankedTitle}
        </h2>
        {filteredCandidates.length === 0 ? (
          <div className="rounded-lg border p-6 text-center">
            <p>
              {hasResults
                ? copy.filters.empty
                : hasCompletedAssessment
                  ? copy.filters.noCandidates
                  : copy.filters.noResults}
            </p>
            {hasResults ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 min-h-11 rounded-md border px-4 py-2"
              >
                {copy.filters.reset}
              </button>
            ) : null}
          </div>
        ) : (
          <ol className="space-y-4">
            {filteredCandidates.map((candidate) => {
              const canonicalRank =
                candidate.canonicalRank ??
                candidates.findIndex((item) => item.id === candidate.id) + 1;
              return (
                <li key={candidate.id}>
                  <CandidateCard
                    candidate={candidate}
                    rank={canonicalRank}
                    presentation={presentation}
                    selected={shortlist.has(candidate.id)}
                    onSelectedChange={(selected) => {
                      setShortlist((current) => {
                        const next = new Set(current);
                        if (selected) next.add(candidate.id);
                        else next.delete(candidate.id);
                        return next;
                      });
                    }}
                    onOpenDetails={() => {
                      detailReturnFocusRef.current =
                        document.activeElement instanceof HTMLElement
                          ? document.activeElement
                          : null;
                      setDetailCandidate(candidate);
                    }}
                  />
                </li>
              );
            })}
          </ol>
        )}
        {threeAnswerAssessment && browseState === "failed" ? (
          <p role="alert" className="rounded-md border p-3 text-sm">
            {threeAnswerCopy.loadFailed}
          </p>
        ) : null}
        {threeAnswerAssessment &&
        (serverPage?.nextCursor ?? presentation.candidatePage.nextCursor) ? (
          <button
            type="button"
            onClick={() => void loadMoreCandidates()}
            disabled={browseState === "loading"}
            className="min-h-11 rounded-md border px-4 py-2 disabled:opacity-60"
          >
            {browseState === "loading"
              ? threeAnswerCopy.loading
              : threeAnswerCopy.loadMore}
          </button>
        ) : null}
      </section>

      <Dialog
        open={Boolean(detailCandidate)}
        onOpenChange={(open) => {
          if (!open) {
            const returnFocus = detailReturnFocusRef.current;
            setDetailCandidate(null);
            requestAnimationFrame(() => returnFocus?.focus());
          }
        }}
      >
        {detailCandidate ? (
          <DialogContent
            showCloseButton={false}
            className="top-0 right-0 left-auto h-svh max-h-svh w-full max-w-full translate-x-0 translate-y-0 overflow-y-auto rounded-none p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-xl sm:p-6"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const returnFocus = detailReturnFocusRef.current;
              window.setTimeout(() => returnFocus?.focus(), 0);
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-muted-foreground text-sm">
                  {copy.details.open}
                </p>
                <DialogTitle className="text-xl">
                  {detailCandidate.title}
                </DialogTitle>
              </div>
              <DialogClose
                aria-label={copy.details.close}
                className="min-h-11 min-w-11 rounded-md border p-2"
              >
                <span aria-hidden>×</span>
              </DialogClose>
            </div>
            <div className="mt-5 space-y-5">
              <section>
                <h3 className="font-semibold">{copy.details.description}</h3>
                <p className="mt-2">
                  {detailCandidate.summaryOnly
                    ? detailCandidate.patientSummary?.studyIntent
                    : (detailCandidate.detailedDescription ??
                      detailCandidate.briefSummary ??
                      copy.details.descriptionUnavailable)}
                </p>
                <p className="mt-2 text-sm">
                  <strong>{copy.details.sponsor}:</strong>{" "}
                  {detailCandidate.patientSummary?.sponsor ??
                    detailCandidate.sponsor ??
                    copy.details.sponsorUnavailable}
                </p>
              </section>
              <section>
                <h3 className="font-semibold">{copy.details.interventions}</h3>
                <ul className="mt-2 list-disc pl-5">
                  {detailCandidate.summaryOnly &&
                  detailCandidate.patientSummary ? (
                    <li>{detailCandidate.patientSummary.intervention}</li>
                  ) : (
                    detailCandidate.interventions.map((item) => (
                      <li key={`${item.sourceName}:${item.type}`}>
                        {item.sourceName} · {item.type}
                      </li>
                    ))
                  )}
                </ul>
              </section>
              {detailCandidate.summaryOnly && detailCandidate.patientSummary ? (
                <section>
                  <h3 className="font-semibold">
                    {V4_COPY.reviewQuestionsHeading}
                  </h3>
                  <ol className="mt-2 list-decimal space-y-2 ps-5">
                    {detailCandidate.patientSummary.reviewQuestions.map(
                      (question) => (
                        <li key={question}>{question}</li>
                      ),
                    )}
                  </ol>
                  <p className="mt-3 text-muted-foreground text-sm">
                    {V4_COPY.clinicalDetailNote}
                  </p>
                </section>
              ) : null}
              <section>
                <h3 className="font-semibold">{copy.details.travel}</h3>
                {detailCandidate.travelInformation?.length ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {detailCandidate.travelInformation.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2">{copy.details.travelUnavailable}</p>
                )}
              </section>
              <section>
                <h3 className="font-semibold">{copy.details.sites}</h3>
                <ul className="mt-2 space-y-3">
                  {detailCandidate.sites.map((site) => (
                    <li key={site.id}>
                      <strong>{site.name}</strong>
                      <p>
                        {[site.city, site.region, site.country]
                          .filter(Boolean)
                          .join(", ") || copy.metadata.locationUnavailable}{" "}
                        · {site.status}
                      </p>
                      {site.contacts.map((contact, index) => (
                        <p
                          key={contact.id ?? index}
                          className="text-muted-foreground text-sm"
                        >
                          {contact.name ??
                            contact.role ??
                            copy.details.contactFallback}
                          {contact.email ? ` · ${contact.email}` : ""}
                          {contact.phone ? ` · ${contact.phone}` : ""}
                        </p>
                      ))}
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h3 className="font-semibold">{copy.details.registry}</h3>
                <p>{detailCandidate.sourceLabel}</p>
                <p>
                  {formatCopy(copy.metadata.registryVersionTemplate, {
                    version: detailCandidate.registryVersionId,
                  })}
                </p>
                <p>
                  {formatCopy(copy.metadata.freshnessTemplate, {
                    freshness: detailCandidate.freshness,
                  })}
                </p>
              </section>
              {presentation.sensitiveEvidence ? (
                <section>
                  {/* i18n-scan-ignore-next-line -- clinician-only v3 qualification panel */}
                  <h3 className="font-semibold">Governed patient evidence</h3>
                  <ul className="mt-2 space-y-3 text-sm">
                    {presentation.sensitiveEvidence.patientEvidence.map(
                      (fact) => (
                        <li key={fact.id} className="rounded-md border p-3">
                          <p>
                            <strong>{fact.kind}:</strong> {fact.value}
                          </p>
                          <p>
                            {fact.verification} · {fact.contradiction} ·{" "}
                            {fact.observedAt}
                          </p>
                          <p className="break-all text-muted-foreground text-xs">
                            {fact.provenance}
                            {fact.sourceDigest ? ` · ${fact.sourceDigest}` : ""}
                          </p>
                          <p className="text-xs">
                            {/* i18n-scan-ignore-next-line -- clinician-only v3 qualification panel */}
                            Review state:{" "}
                            {fact.review?.decision ?? "not reviewed"}
                          </p>
                          {fact.sourceDigest ? (
                            <div className="mt-2 flex flex-wrap gap-2 print:hidden">
                              <button
                                type="button"
                                onClick={() =>
                                  setEvidenceReviewDraft({
                                    fact,
                                    decision: "verify",
                                  })
                                }
                                className="rounded border px-2 py-1"
                              >
                                {/* i18n-scan-ignore-next-line -- clinician-only v3 qualification control */}
                                Verify
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEvidenceReviewDraft({
                                    fact,
                                    decision: "reject",
                                  })
                                }
                                className="rounded border px-2 py-1"
                              >
                                {/* i18n-scan-ignore-next-line -- clinician-only v3 qualification control */}
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEvidenceReviewDraft({
                                    fact,
                                    decision: "correct",
                                  })
                                }
                                className="rounded border px-2 py-1"
                              >
                                {/* i18n-scan-ignore-next-line -- clinician-only v3 qualification control */}
                                Correct
                              </button>
                            </div>
                          ) : null}
                        </li>
                      ),
                    )}
                  </ul>
                  {evidenceReviewStatus ? (
                    <p
                      className="mt-2 text-muted-foreground text-xs"
                      aria-live="polite"
                    >
                      {evidenceReviewStatus}
                    </p>
                  ) : null}
                </section>
              ) : null}
              {presentation.discoveryAudit ? (
                <section>
                  {/* i18n-scan-ignore-next-line -- clinician-only v3 qualification panel */}
                  <h3 className="font-semibold">Discovery audit</h3>
                  {presentation.discoveryAudit
                    .filter(
                      (decision) =>
                        decision.registryVersionId ===
                        detailCandidate.registryVersionId,
                    )
                    .map((decision) => (
                      <div
                        key={decision.registryVersionId}
                        className="mt-2 text-sm"
                      >
                        <p>
                          {decision.studyScope ?? "legacy scope unavailable"} ·{" "}
                          {decision.outcome}
                        </p>
                        <p>{decision.reasons.join("; ")}</p>
                        <p className="break-all text-muted-foreground text-xs">
                          {(decision.registryEvidenceRefs ?? []).join("; ")}
                        </p>
                      </div>
                    ))}
                </section>
              ) : null}
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
      <StructuredClinicalReviewDialog
        open={evidenceReviewDraft !== null}
        title={V4_COPY.reasonLabel}
        correctionKind={
          evidenceReviewDraft?.decision === "correct" ? "evidence" : "none"
        }
        onOpenChange={(open) => {
          if (!open) setEvidenceReviewDraft(null);
        }}
        onSubmit={(values) => {
          const draft = evidenceReviewDraft;
          if (!draft) return;
          void reviewEvidence(draft.fact, draft.decision, values);
        }}
      />
    </div>
  );
}
