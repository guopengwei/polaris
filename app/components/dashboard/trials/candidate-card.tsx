import { AlertTriangleIcon, ExternalLinkIcon, InfoIcon } from "lucide-react";
import { useState } from "react";
import { useI18n } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  CriterionFinding,
} from "~/lib/trial-candidate-assessment/contracts";
import {
  CriterionReviewDialog,
  type CriterionReviewDraft,
} from "./criterion-review-dialog";
import { FindingList } from "./finding-list";
import {
  type ResultsCopy,
  useResultsCopy,
  V4_COPY,
} from "./trial-results-copy";
import { candidateCountries, recruitmentStates } from "./use-candidate-browser";

function formatDistanceKm(distance: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "kilometer",
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(distance);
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
          : formatTranslation(copy.evidence.exclusionConcernSummaryMany, {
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
          : formatTranslation(copy.evidence.inclusionConcernSummaryMany, {
              count: inclusionCount,
            }),
    });
  }

  return summaries;
}

export function CandidateCard({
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
  const canReview = presentation.actions.includes("append-review-disposition");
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
  const [criterionReviewDraft, setCriterionReviewDraft] =
    useState<CriterionReviewDraft>(null);
  const automaticFindingCount = candidate.criterionFindings.filter(
    (finding) => finding.reviewState === "automatic-unconfirmed",
  ).length;
  const screeningOutlook = candidate.screeningOutlook;
  const threeAnswers = Boolean(
    candidate.clinicalRelevance &&
      screeningOutlook &&
      candidate.recruitingSiteProximity,
  );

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
      aria-label={formatTranslation(threeAnswerCopy.candidateLabelTemplate, {
        rank: candidate.canonicalRank ?? rank,
        title: candidate.title,
        identifier: candidate.nctId,
      })}
      className="print-avoid-break min-w-0 rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:p-5"
    >
      <header className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-muted-foreground text-sm">
            {formatTranslation(copy.rankTemplate, { rank })}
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
                  {formatTranslation(copy.score.valueTemplate, { score })}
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
                  ? formatTranslation(V4_COPY.inconclusiveExplanationTemplate, {
                      questions: candidate.patientSummary.questionsCount,
                    })
                  : formatTranslation(V4_COPY.mixedExplanationTemplate, {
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
                  {formatTranslation(threeAnswerCopy.distanceTemplate, {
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
            onReviewException={canReview ? reviewAutomaticException : undefined}
          />
          {candidate.criterionFindings.some(
            (finding) => finding.criterionKind === "unspecified",
          ) ? (
            <FindingList
              candidate={candidate}
              kind="unspecified"
              presentation={presentation}
              onReviewException={
                canReview ? reviewAutomaticException : undefined
              }
            />
          ) : null}
          <FindingList
            candidate={candidate}
            kind="exclusion"
            presentation={presentation}
            onReviewException={canReview ? reviewAutomaticException : undefined}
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
                {formatTranslation(copy.metadata.reviewTierTemplate, {
                  tier:
                    candidate.reviewTier?.replaceAll("-", " ") ?? "unavailable",
                })}
              </p>
            )
          ) : null}
          <p>
            {candidate.summaryOnly
              ? `${V4_COPY.registryInformation}: ${candidate.freshness === "current" ? candidate.freshness : V4_COPY.registryMayBeOutdated}`
              : formatTranslation(copy.metadata.freshnessTemplate, {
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
              {formatTranslation(V4_COPY.confirmAllTemplate, {
                count: automaticFindingCount,
              })}
            </button>
          ) : null}
          {criterionReviewStatus ? (
            <span role="status" className="self-center text-xs">
              {formatTranslation(V4_COPY.reviewStatusTemplate, {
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
      <CriterionReviewDialog
        draft={criterionReviewDraft}
        candidate={candidate}
        presentation={presentation}
        onClose={() => setCriterionReviewDraft(null)}
        onStatus={setCriterionReviewStatus}
      />
    </article>
  );
}
