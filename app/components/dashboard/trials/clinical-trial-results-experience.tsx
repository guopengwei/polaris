import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  InfoIcon,
  SearchIcon,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "~/components/ui/dialog";
import { useTranslations } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type { TranslationDictionary } from "~/lib/i18n/types";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  CriterionFinding,
  FindingState,
} from "~/lib/trial-candidate-assessment/contracts";
import {
  buildPresentationCsv,
  buildPresentationShareText,
} from "~/lib/trial-results/client-export";
import type { TrialResultsExecutionState } from "~/lib/trial-results/execution";

export type { TrialResultsExecutionState } from "~/lib/trial-results/execution";

type ResultsCopy =
  TranslationDictionary["dashboard"]["trials"]["resultsExperience"];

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
}: {
  candidate: CandidatePresentation;
  kind: "inclusion" | "exclusion" | "unspecified";
  presentation: AssessmentPresentation;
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
          {sectionCopy.emptyMessage}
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
  const headingId = `candidate-${candidate.id}-title`;
  const score =
    candidate.relevanceScore === null
      ? null
      : Math.max(0, Math.min(100, Math.round(candidate.relevanceScore)));
  const locations = candidateCountries(candidate);
  const statuses = recruitmentStates(candidate);
  const concerns = candidateConcernSummaries(candidate, copy);

  return (
    <article
      aria-labelledby={headingId}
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
                className="inline-flex min-h-11 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                dir="ltr"
              >
                {candidate.nctId}
                <ExternalLinkIcon className="size-3" aria-hidden />
              </a>
            ) : (
              <span>{candidate.nctId}</span>
            )}
            <span>
              {statuses.join(", ") || copy.metadata.recruitmentUnavailable}
            </span>
            <span>
              {candidate.phases.join(", ") || copy.metadata.phaseUnavailable}
            </span>
            <span>
              {locations.join(", ") || copy.metadata.locationUnavailable}
            </span>
          </div>
        </div>
        <div className="shrink-0 rounded-lg border bg-muted/30 p-3 sm:w-56">
          <p className="font-semibold text-sm">{copy.score.label}</p>
          {score === null ? (
            <p className="mt-1 text-muted-foreground text-sm">
              {copy.score.unavailable}
            </p>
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
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section aria-labelledby={`${candidate.id}-relevant`}>
          <h4 id={`${candidate.id}-relevant`} className="font-semibold text-sm">
            {copy.evidence.why}
          </h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {candidate.tierReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby={`${candidate.id}-concern`}>
          <h4 id={`${candidate.id}-concern`} className="font-semibold text-sm">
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
          <h4 id={`${candidate.id}-confirm`} className="font-semibold text-sm">
            {copy.evidence.confirmation}
          </h4>
          {candidate.unknowns.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {candidate.unknowns.map((unknown) => (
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

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <FindingList
          candidate={candidate}
          kind="inclusion"
          presentation={presentation}
        />
        {candidate.criterionFindings.some(
          (finding) => finding.criterionKind === "unspecified",
        ) ? (
          <FindingList
            candidate={candidate}
            kind="unspecified"
            presentation={presentation}
          />
        ) : null}
        <FindingList
          candidate={candidate}
          kind="exclusion"
          presentation={presentation}
        />
      </div>

      <footer className="mt-5 flex flex-col gap-3 border-t pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground">
          <p>
            {formatCopy(copy.metadata.reviewTierTemplate, {
              tier: candidate.reviewTier.replaceAll("-", " "),
            })}
          </p>
          <p>
            {formatCopy(copy.metadata.freshnessTemplate, {
              freshness: candidate.freshness,
            })}
            {candidate.registryUpdatedAt
              ? ` · ${candidate.registryUpdatedAt.slice(0, 10)}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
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
}: ClinicalTrialResultsExperienceProps) {
  const copy = useResultsCopy();
  const candidates = presentation.candidatePage.items;
  const [query, setQuery] = useState("");
  const [recruitment, setRecruitment] = useState("all");
  const [country, setCountry] = useState("all");
  const [phase, setPhase] = useState("all");
  const [criterionState, setCriterionState] = useState("all");
  const [shortlist, setShortlist] = useState<Set<string>>(() => new Set());
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [detailCandidate, setDetailCandidate] =
    useState<CandidatePresentation | null>(null);
  const detailReturnFocusRef = useRef<HTMLElement | null>(null);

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
        searchMatches &&
        (recruitment === "all" ||
          recruitmentStates(candidate).includes(recruitment)) &&
        (country === "all" ||
          candidateCountries(candidate).includes(country)) &&
        (phase === "all" || candidate.phases.includes(phase)) &&
        criterionFilterMatches(candidate, criterionState)
      );
    });
  }, [candidates, country, criterionState, phase, query, recruitment]);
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
    setCriterionState("all");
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

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-5 px-3 py-4 sm:px-6">
      <header className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-medium text-primary text-sm">{copy.eyebrow}</p>
            <h1 className="font-bold text-2xl sm:text-3xl">
              {condition
                ? formatCopy(copy.conditionTitleTemplate, { condition })
                : copy.title}
            </h1>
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
            <label>
              <span className="text-sm">{copy.filters.criterionState}</span>
              <select
                value={criterionState}
                onChange={(event) => setCriterionState(event.target.value)}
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
            <div className="flex flex-wrap items-center gap-2">
              <p aria-live="polite" className="text-muted-foreground text-sm">
                {formatCopy(copy.filters.countTemplate, {
                  filtered: filteredCandidates.length,
                  total: candidates.length,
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

      <section aria-labelledby="ranked-candidates-title" className="space-y-4">
        <h2 id="ranked-candidates-title" className="font-semibold text-xl">
          {copy.rankedTitle}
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
                  {detailCandidate.detailedDescription ??
                    detailCandidate.briefSummary ??
                    copy.details.descriptionUnavailable}
                </p>
                <p className="mt-2 text-sm">
                  <strong>{copy.details.sponsor}:</strong>{" "}
                  {detailCandidate.sponsor ?? copy.details.sponsorUnavailable}
                </p>
              </section>
              <section>
                <h3 className="font-semibold">{copy.details.interventions}</h3>
                <ul className="mt-2 list-disc pl-5">
                  {detailCandidate.interventions.map((item) => (
                    <li key={`${item.sourceName}:${item.type}`}>
                      {item.sourceName} · {item.type}
                    </li>
                  ))}
                </ul>
              </section>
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
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
