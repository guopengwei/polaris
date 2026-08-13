import { useEffect, useState } from "react";

import type {
  AssessmentLifecycle,
  AssessmentPresentation,
  CandidatePresentation,
  CandidatePresentationPage,
  FindingState,
  ReviewTier,
} from "~/lib/trial-candidate-assessment";

const TIER_LABELS: Record<ReviewTier, string> = {
  "review-first": "Review first",
  "possible-with-questions": "Possible with questions",
  "lower-priority-or-conflicts": "Lower priority or conflicts",
};

const FRESHNESS_LABELS: Record<CandidatePresentation["freshness"], string> = {
  current: "Current registry evidence",
  aging: "Aging registry evidence",
  stale: "Stale registry evidence",
  unavailable: "Registry evidence unavailable",
  superseded: "Superseded registry evidence",
};

function CandidateCard({
  candidate,
  instance,
}: {
  candidate: CandidatePresentation;
  instance: "portfolio" | "complete";
}) {
  const instanceId = `${instance}-${candidate.id}`;
  const headingId = `${instanceId}-title`;
  return (
    <article
      aria-labelledby={headingId}
      className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-muted-foreground text-sm">
            {TIER_LABELS[candidate.reviewTier]}
          </p>
          <h3 id={headingId} className="break-words font-semibold text-lg">
            {candidate.title}
          </h3>
        </div>
        <span className="rounded-full border px-2 py-1 font-medium text-xs">
          {FRESHNESS_LABELS[candidate.freshness]}
        </span>
      </div>

      <p className="mt-2 break-all text-muted-foreground text-sm">
        {candidate.sourceLabel}
      </p>
      <p className="mt-2 text-sm">{candidate.accountingReason}</p>

      <section aria-labelledby={`${instanceId}-why`} className="mt-4">
        <h4 id={`${instanceId}-why`} className="font-semibold">
          Why it appears here
        </h4>
        <ul className="list-disc space-y-1 pl-5">
          {candidate.tierReasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </section>

      {candidate.conflicts.length > 0 && (
        <section aria-labelledby={`${instanceId}-conflicts`} className="mt-4">
          <h4 id={`${instanceId}-conflicts`} className="font-semibold">
            Verified Conflicts
          </h4>
          <ul className="list-disc space-y-1 pl-5">
            {candidate.conflicts.map((conflict) => (
              <li key={conflict}>{conflict}</li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby={`${instanceId}-unknowns`} className="mt-4">
        <h4 id={`${instanceId}-unknowns`} className="font-semibold">
          Unknowns and questions
        </h4>
        {candidate.unknowns.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5">
            {candidate.unknowns.map((unknown) => (
              <li key={unknown}>{unknown}</li>
            ))}
          </ul>
        ) : (
          <p>None recorded; eligibility is still unconfirmed.</p>
        )}
      </section>

      <details className="mt-4 rounded-md border p-3">
        <summary className="cursor-pointer font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Review exact criteria and evidence
        </summary>
        <div className="mt-3 space-y-3">
          <section>
            <h5 className="font-medium">Ordering factors</h5>
            <ul className="list-disc pl-5">
              {candidate.orderingFactors.map((factor) => (
                <li key={factor.factor}>{factor.explanation}</li>
              ))}
            </ul>
          </section>
          {candidate.criterionFindings.map((finding) => (
            <section key={finding.criterionId} className="break-words">
              <h5 className="font-medium">{finding.criterionText}</h5>
              <p>
                Finding: {finding.state.replace("_", " ")} · Method:{" "}
                {finding.method} {finding.methodVersion}
              </p>
              <p className="break-all text-muted-foreground text-sm">
                Registry evidence: {finding.registryEvidenceRef}
              </p>
              <p className="break-all text-muted-foreground text-sm">
                Patient evidence:{" "}
                {finding.patientEvidenceRefs.join(", ") || "none recorded"}
              </p>
            </section>
          ))}
          <section>
            <h5 className="font-medium">Registry Version</h5>
            <dl className="grid gap-x-3 text-sm sm:grid-cols-[max-content_1fr]">
              <dt>Version identifier</dt>
              <dd className="break-all">{candidate.registryVersionId}</dd>
              <dt>Cross-registry cluster</dt>
              <dd className="break-all">{candidate.clusterId}</dd>
              <dt>Trial phases</dt>
              <dd>{candidate.phases.join(", ") || "Not reported"}</dd>
            </dl>
          </section>
          <section>
            <h5 className="font-medium">Interventions</h5>
            {candidate.interventions.length > 0 ? (
              <ul className="list-disc space-y-2 pl-5">
                {candidate.interventions.map((intervention) => (
                  <li key={`${intervention.sourceName}:${intervention.type}`}>
                    <p>
                      {intervention.sourceName} ({intervention.type})
                    </p>
                    <p className="text-muted-foreground text-sm">
                      Modalities:{" "}
                      {intervention.modalities.join(", ") || "not reported"}
                      {"; "}
                      mechanisms:{" "}
                      {intervention.mechanisms.join(", ") || "not reported"}
                      {"; "}
                      targets:{" "}
                      {intervention.targets.join(", ") || "not reported"}
                      {"; "}
                      combination: {intervention.combination ? "yes" : "no"}
                    </p>
                    <p className="break-all text-muted-foreground text-sm">
                      Provenance: {intervention.provenance}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                No intervention detail was reported in this Registry Version.
              </p>
            )}
          </section>
          <section>
            <h5 className="font-medium">Sites and contacts</h5>
            {candidate.sites.length > 0 ? (
              <ul className="list-disc pl-5">
                {candidate.sites.map((site) => (
                  <li key={site.id} className="mb-3">
                    <p>
                      {site.name} ({site.id}) — {site.status}
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {[site.city, site.region, site.country]
                        .filter(Boolean)
                        .join(", ") || "Location not reported"}{" "}
                      · location precision: {site.precision}
                      {site.distanceKm === undefined
                        ? ""
                        : ` · ${site.distanceKm} km away`}
                      {` · remote participation: ${site.remoteParticipation}`}
                    </p>
                    {site.remoteEvidence && (
                      <p className="break-all text-muted-foreground text-sm">
                        Remote evidence: {site.remoteEvidence}
                      </p>
                    )}
                    {site.contacts.length > 0 ? (
                      <ul className="mt-1 list-[circle] pl-5">
                        {site.contacts.map((contact, index) => (
                          <li key={contact.id ?? `${site.id}:contact:${index}`}>
                            {[contact.role, contact.name]
                              .filter(Boolean)
                              .join(": ") || "Registry contact"}
                            {contact.email ? ` · ${contact.email}` : ""}
                            {contact.phone ? ` · ${contact.phone}` : ""}
                            <span className="block break-all text-muted-foreground text-sm">
                              Source: {contact.source}; retrieved{" "}
                              <time dateTime={contact.retrievedAt}>
                                {contact.retrievedAt}
                              </time>
                              {contact.checkedAt ? (
                                <>
                                  ; checked{" "}
                                  <time dateTime={contact.checkedAt}>
                                    {contact.checkedAt}
                                  </time>
                                </>
                              ) : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted-foreground text-sm">
                        No registry contact was reported for this site.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No site evidence is available in this Registry Version.</p>
            )}
          </section>
        </div>
      </details>
      <p className="mt-4 rounded-md bg-muted p-3 text-sm">
        <strong>Safe next action:</strong> {candidate.safeNextAction}
      </p>
    </article>
  );
}

export function TrialCandidateAssessmentView({
  presentation,
}: {
  presentation: AssessmentPresentation;
}) {
  const pageSize = 10;
  const [tierFilter, setTierFilter] = useState<ReviewTier | "all">("all");
  const [accountingFilter, setAccountingFilter] = useState<
    CandidatePresentation["accountingState"] | "all"
  >("all");
  const [criterionState, setCriterionState] = useState<FindingState | "">("");
  const [phase, setPhase] = useState("");
  const [source, setSource] = useState("");
  const [freshness, setFreshness] = useState("");
  const [country, setCountry] = useState("");
  const [siteId, setSiteId] = useState("");
  const [maximumDistanceKm, setMaximumDistanceKm] = useState("");
  const [intervention, setIntervention] = useState("");
  const [modality, setModality] = useState("");
  const [mechanism, setMechanism] = useState("");
  const [recruitmentStatus, setRecruitmentStatus] = useState("");
  const [preferenceFit, setPreferenceFit] = useState("");
  const [lifecycle, setLifecycle] = useState<AssessmentLifecycle | "">("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [cursorHistory, setCursorHistory] = useState<Array<string | null>>([]);
  const [serverPage, setServerPage] =
    useState<CandidatePresentationPage | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const exportUrl = `/api/patients/${encodeURIComponent(presentation.patientId)}/trial-candidate-assessments/${encodeURIComponent(presentation.assessmentId)}/export`;
  useEffect(() => {
    const controller = new AbortController();
    const search = new URLSearchParams({ pageSize: String(pageSize) });
    if (tierFilter !== "all") search.append("tier", tierFilter);
    if (accountingFilter !== "all") {
      search.append("state", accountingFilter);
    }
    const optionalFilters = {
      criterionState,
      phase,
      source,
      freshness,
      country,
      siteId,
      maximumDistanceKm,
      intervention,
      modality,
      mechanism,
      recruitmentStatus,
      preferenceFit,
      lifecycle,
    };
    for (const [name, value] of Object.entries(optionalFilters)) {
      if (value.trim()) search.append(name, value.trim());
    }
    if (cursor) search.set("cursor", cursor);
    void fetch(
      `/api/patients/${encodeURIComponent(presentation.patientId)}/trial-candidate-assessments/${encodeURIComponent(presentation.assessmentId)}/candidates?${search}`,
      { signal: controller.signal, headers: { Accept: "application/json" } },
    )
      .then((response) => {
        if (!response.ok) throw new Error("candidate-page-unavailable");
        return response.json() as Promise<CandidatePresentationPage>;
      })
      .then(setServerPage)
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setServerPage(null);
        }
      });
    return () => controller.abort();
  }, [
    accountingFilter,
    country,
    criterionState,
    cursor,
    freshness,
    intervention,
    lifecycle,
    maximumDistanceKm,
    mechanism,
    modality,
    phase,
    preferenceFit,
    presentation.assessmentId,
    presentation.patientId,
    recruitmentStatus,
    siteId,
    source,
    tierFilter,
  ]);
  const candidatePage = serverPage?.items ?? presentation.candidatePage.items;
  const matchingTotal = serverPage?.total ?? presentation.candidatePage.total;
  const pageCount = Math.max(1, Math.ceil(matchingTotal / pageSize));
  const pageNumber = cursorHistory.length + 1;

  function resetCandidatePage(): void {
    setCursor(null);
    setCursorHistory([]);
    setServerPage(null);
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-3 py-4 sm:px-6">
      <section aria-labelledby="assessment-title">
        <h1 id="assessment-title" className="font-bold text-2xl">
          Trial Candidate Assessment
        </h1>
        <p role="note" className="mt-2 rounded-md border p-3">
          {presentation.safetyNotice}
        </p>
        <div role="status" aria-live="polite" className="mt-3 text-sm">
          <p>{presentation.coverageSummary}</p>
          {presentation.sourceWarnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
          {presentation.lifecycle !== "current" && (
            <p>
              This assessment is {presentation.lifecycle} and may need
              reassessment.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="portfolio-title" className="space-y-3">
        <h2 id="portfolio-title" className="font-semibold text-xl">
          Review Portfolio
        </h2>
        {presentation.portfolio.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {presentation.portfolio.map((candidate) => (
              <CandidateCard
                key={candidate.id}
                candidate={candidate}
                instance="portfolio"
              />
            ))}
          </div>
        ) : (
          <p>No Trial Candidates were selected for the Review Portfolio.</p>
        )}
      </section>

      <section aria-labelledby="review-history-title" className="space-y-3">
        <h2 id="review-history-title" className="font-semibold text-xl">
          Clinician review history
        </h2>
        <p className="text-muted-foreground text-sm">
          Human review events are append-only and do not rewrite the machine
          assessment above.
        </p>
        {presentation.reviewHistory.length > 0 ? (
          <ol className="space-y-2">
            {presentation.reviewHistory.map((event) => (
              <li key={event.id} className="rounded-md border p-3">
                <p className="font-medium">
                  {event.eventType === "evidence-correction"
                    ? "Evidence correction proposed"
                    : "Review disposition"}
                  {event.candidateId ? ` · ${event.candidateId}` : ""}
                </p>
                <p>{event.disposition}</p>
                <p>{event.reason}</p>
                {event.correctionSummary && <p>{event.correctionSummary}</p>}
                <time
                  dateTime={event.createdAt}
                  className="text-muted-foreground text-sm"
                >
                  {event.createdAt}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <p>No clinician Review Dispositions have been recorded.</p>
        )}
      </section>

      <section aria-labelledby="exports-title" className="space-y-3">
        <h2 id="exports-title" className="font-semibold text-xl">
          Discussion packet and exports
        </h2>
        <p>
          Every format preserves the screening-only notice, coverage,
          provenance, unknowns, sites, contact freshness, and clinician review
          history.
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            ["Print", "print"],
            ["PDF", "pdf"],
            ["CSV", "csv"],
            ["Email-safe text", "email"],
          ].map(([label, format]) => (
            <a
              key={format}
              className="rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href={`${exportUrl}?format=${format}`}
              target={format === "print" ? "_blank" : undefined}
              rel={format === "print" ? "noreferrer" : undefined}
            >
              {label}
            </a>
          ))}
          <button
            type="button"
            className="rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              void fetch(`${exportUrl}?format=markdown`, {
                headers: { Accept: "text/markdown" },
              })
                .then((response) => {
                  if (!response.ok) throw new Error("copy-export-unavailable");
                  return response.text();
                })
                .then((content) => navigator.clipboard.writeText(content))
                .then(() => setCopyStatus("Discussion packet copied."))
                .catch(() =>
                  setCopyStatus("Discussion packet could not be copied."),
                );
            }}
          >
            Copy discussion packet
          </button>
        </div>
        {copyStatus ? (
          <p role="status" aria-live="polite">
            {copyStatus}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="all-candidates-title" className="space-y-3">
        <h2 id="all-candidates-title" className="font-semibold text-xl">
          All retained candidates
        </h2>
        <p>{matchingTotal} complete candidates match the active filters.</p>
        <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
          <label>
            Review Tier
            <select
              className="mt-1 block w-full rounded-md border bg-background p-2"
              value={tierFilter}
              onChange={(event) => {
                setTierFilter(event.target.value as ReviewTier | "all");
                resetCandidatePage();
              }}
            >
              <option value="all">All tiers</option>
              {Object.entries(TIER_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Candidate state
            <select
              className="mt-1 block w-full rounded-md border bg-background p-2"
              value={accountingFilter}
              onChange={(event) => {
                setAccountingFilter(
                  event.target.value as
                    | CandidatePresentation["accountingState"]
                    | "all",
                );
                resetCandidatePage();
              }}
            >
              <option value="all">All states</option>
              <option value="featured">Featured</option>
              <option value="retained">Retained</option>
              <option value="deferred">Deferred</option>
              <option value="unresolved">Unresolved</option>
              <option value="excluded">Excluded</option>
            </select>
          </label>
          <details className="sm:col-span-2">
            <summary className="cursor-pointer font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              More candidate filters
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label>
                Criterion state
                <select
                  className="mt-1 block w-full rounded-md border bg-background p-2"
                  value={criterionState}
                  onChange={(event) => {
                    setCriterionState(event.target.value as FindingState | "");
                    resetCandidatePage();
                  }}
                >
                  <option value="">All criterion states</option>
                  <option value="met">Met</option>
                  <option value="not_met">Not met</option>
                  <option value="unknown">Unknown</option>
                </select>
              </label>
              {[
                ["Trial phase", phase, setPhase, "phase"],
                ["Registry source", source, setSource, "source"],
                ["Freshness", freshness, setFreshness, "freshness"],
                ["Country", country, setCountry, "country"],
                ["Site identifier", siteId, setSiteId, "siteId"],
                [
                  "Maximum distance (km)",
                  maximumDistanceKm,
                  setMaximumDistanceKm,
                  "maximumDistanceKm",
                ],
                ["Intervention", intervention, setIntervention, "intervention"],
                ["Modality", modality, setModality, "modality"],
                ["Mechanism", mechanism, setMechanism, "mechanism"],
                [
                  "Recruitment status",
                  recruitmentStatus,
                  setRecruitmentStatus,
                  "recruitmentStatus",
                ],
              ].map(([label, value, setter, name]) => (
                <label key={name as string}>
                  {label as string}
                  <input
                    className="mt-1 block w-full rounded-md border bg-background p-2"
                    name={name as string}
                    type={name === "maximumDistanceKm" ? "number" : "text"}
                    min={name === "maximumDistanceKm" ? 0 : undefined}
                    value={value as string}
                    onChange={(event) => {
                      (setter as (next: string) => void)(event.target.value);
                      resetCandidatePage();
                    }}
                  />
                </label>
              ))}
              <label>
                Preference fit
                <select
                  className="mt-1 block w-full rounded-md border bg-background p-2"
                  value={preferenceFit}
                  onChange={(event) => {
                    setPreferenceFit(event.target.value);
                    resetCandidatePage();
                  }}
                >
                  <option value="">All preference fits</option>
                  <option value="aligned">Aligned</option>
                  <option value="partial">Partial</option>
                  <option value="not-aligned">Not aligned</option>
                  <option value="unknown">Unknown</option>
                </select>
              </label>
              <label>
                Assessment lifecycle
                <select
                  className="mt-1 block w-full rounded-md border bg-background p-2"
                  value={lifecycle}
                  onChange={(event) => {
                    setLifecycle(
                      event.target.value as AssessmentLifecycle | "",
                    );
                    resetCandidatePage();
                  }}
                >
                  <option value="">All lifecycle states</option>
                  {[
                    "current",
                    "stale",
                    "reassessing",
                    "superseded",
                    "failed",
                    "legacy",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>
        </div>
        {candidatePage.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {candidatePage.map((candidate) => (
              <CandidateCard
                key={candidate.id}
                candidate={candidate}
                instance="complete"
              />
            ))}
          </div>
        ) : (
          <p>No candidates match the active filters.</p>
        )}
        <nav aria-label="Candidate pages" className="flex items-center gap-3">
          <button
            type="button"
            className="rounded-md border px-3 py-2 disabled:opacity-50"
            disabled={cursorHistory.length === 0}
            onClick={() => {
              const history = [...cursorHistory];
              setCursor(history.pop() ?? null);
              setCursorHistory(history);
            }}
          >
            Previous
          </button>
          <span aria-live="polite">
            Page {pageNumber} of {pageCount}
          </span>
          <button
            type="button"
            className="rounded-md border px-3 py-2 disabled:opacity-50"
            disabled={!serverPage?.nextCursor}
            onClick={() => {
              if (!serverPage?.nextCursor) return;
              setCursorHistory((history) => [...history, cursor]);
              setCursor(serverPage.nextCursor);
            }}
          >
            Next
          </button>
        </nav>
      </section>
    </main>
  );
}
