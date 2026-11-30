import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  InfoIcon,
  SearchIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "~/components/ui/dialog";
import { useI18n } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  PatientEvidence,
} from "~/lib/trial-candidate-assessment/contracts";
import {
  buildPresentationCsv,
  buildPresentationShareText,
} from "~/lib/trial-results/client-export";
import type { TrialResultsExecutionState } from "~/lib/trial-results/execution";
import { CandidateCard } from "./candidate-card";
import {
  type ClinicalReviewValues,
  StructuredClinicalReviewDialog,
} from "./criterion-review-dialog";
import { EvidenceReviewActions } from "./evidence-review-actions";
import { useResultsCopy, V4_COPY } from "./trial-results-copy";
import {
  type CandidateBrowseFilterState,
  useCandidateBrowser,
} from "./use-candidate-browser";

export type { TrialResultsExecutionState } from "~/lib/trial-results/execution";

const REGISTRY_FRESHNESS_OPTIONS = [
  "current",
  "aging",
  "stale",
  "unavailable",
  "superseded",
] as const;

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

export function ClinicalTrialResultsExperience(
  props: ClinicalTrialResultsExperienceProps,
) {
  const { patientId, assessmentId } = props.presentation;
  return (
    <ScopedTrialResults
      key={JSON.stringify([
        patientId,
        assessmentId,
        props.presentation.audience,
      ])}
      {...props}
    />
  );
}

function ScopedTrialResults({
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
  const {
    filters,
    setFilter,
    options,
    filteredCandidates,
    candidates,
    total,
    nextCursor,
    browseState,
    loadMoreCandidates,
    resetFilters,
  } = useCandidateBrowser(presentation);
  const {
    query,
    recruitment,
    country,
    phase,
    freshness,
    criterionState,
    screeningOutlook,
    maximumDistanceKm,
  } = filters;
  const threeAnswerAssessment =
    presentation.contractVersion === "trial-candidate-assessment/5";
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
  const hasResults =
    presentation.candidatePage.total > 0 || candidates.length > 0;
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

  async function reviewEvidence(
    fact: PatientEvidence,
    decision: "verify" | "reject" | "correct",
    values: ClinicalReviewValues,
  ) {
    if (!fact.sourceDigest) return;
    setEvidenceReviewStatus("saving");
    try {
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
    } catch {
      setEvidenceReviewStatus("failed");
    }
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
                ? formatTranslation(copy.conditionTitleTemplate, { condition })
                : copy.title}
            </Heading>
            {patientName ? (
              <p className="mt-1 font-medium text-sm">
                {formatTranslation(copy.patientContextTemplate, {
                  patient: patientName,
                })}
              </p>
            ) : null}
            <p className="mt-1 text-muted-foreground text-sm">
              {hasCompletedAssessment
                ? formatTranslation(copy.snapshotTemplate, {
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
              ? ` · ${formatTranslation(copy.execution.attemptTemplate, { attempt })}`
              : null}
            {priorSnapshot ? (
              <p>
                {formatTranslation(copy.execution.priorSnapshotTemplate, {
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
                  onChange={(event) => setFilter("query", event.target.value)}
                  className="min-h-11 w-full rounded-md border bg-background py-2 ps-9 pe-3"
                />
              </span>
            </label>
            {[
              [
                copy.filters.recruitment,
                recruitment,
                (value: string) => setFilter("recruitment", value),
                options.recruitment,
              ],
              [
                copy.filters.country,
                country,
                (value: string) => setFilter("country", value),
                options.countries,
              ],
              [
                copy.filters.phase,
                phase,
                (value: string) => setFilter("phase", value),
                options.phases,
              ],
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
                    setFilter(
                      "criterionState",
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
                        setFilter(
                          "screeningOutlook",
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
                      onChange={(event) =>
                        setFilter("freshness", event.target.value)
                      }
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
                        setFilter("maximumDistanceKm", event.target.value)
                      }
                      className="mt-1 min-h-11 w-full rounded-md border bg-background p-2 sm:w-48"
                    />
                  </label>
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p aria-live="polite" className="text-muted-foreground text-sm">
                {formatTranslation(copy.filters.countTemplate, {
                  filtered: filteredCandidates.length,
                  total: total,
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
              {formatTranslation(copy.exports.copyShortlist, {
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
        {threeAnswerAssessment && nextCursor ? (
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
                  {formatTranslation(copy.metadata.registryVersionTemplate, {
                    version: detailCandidate.registryVersionId,
                  })}
                </p>
                <p>
                  {formatTranslation(copy.metadata.freshnessTemplate, {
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
                          {fact.sourceDigest &&
                          presentation.actions.includes(
                            "append-review-disposition",
                          ) ? (
                            <EvidenceReviewActions
                              onReview={(decision) =>
                                setEvidenceReviewDraft({ fact, decision })
                              }
                            />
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
