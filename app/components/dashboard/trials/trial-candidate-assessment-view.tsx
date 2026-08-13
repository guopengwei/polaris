import type {
  AssessmentPresentation,
  CandidatePresentation,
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

function CandidateCard({ candidate }: { candidate: CandidatePresentation }) {
  return (
    <article
      aria-labelledby={`${candidate.id}-title`}
      className="rounded-lg border bg-card p-4 text-card-foreground shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-muted-foreground text-sm">
            {TIER_LABELS[candidate.reviewTier]}
          </p>
          <h3
            id={`${candidate.id}-title`}
            className="break-words font-semibold text-lg"
          >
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

      {candidate.conflicts.length > 0 && (
        <section aria-labelledby={`${candidate.id}-conflicts`} className="mt-4">
          <h4 id={`${candidate.id}-conflicts`} className="font-semibold">
            Verified Conflicts
          </h4>
          <ul className="list-disc space-y-1 pl-5">
            {candidate.conflicts.map((conflict) => (
              <li key={conflict}>{conflict}</li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby={`${candidate.id}-unknowns`} className="mt-4">
        <h4 id={`${candidate.id}-unknowns`} className="font-semibold">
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
        </div>
      </details>
    </article>
  );
}

export function TrialCandidateAssessmentView({
  presentation,
}: {
  presentation: AssessmentPresentation;
}) {
  const portfolioIds = new Set(presentation.portfolioCandidateIds);
  const portfolio = presentation.candidates.filter((candidate) =>
    portfolioIds.has(candidate.id),
  );
  const remaining = presentation.candidates.filter(
    (candidate) => !portfolioIds.has(candidate.id),
  );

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
        {portfolio.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {portfolio.map((candidate) => (
              <CandidateCard key={candidate.id} candidate={candidate} />
            ))}
          </div>
        ) : (
          <p>No Trial Candidates were selected for the Review Portfolio.</p>
        )}
      </section>

      <section aria-labelledby="all-candidates-title" className="space-y-3">
        <h2 id="all-candidates-title" className="font-semibold text-xl">
          All retained candidates
        </h2>
        <p>{presentation.candidates.length} candidates retained for review.</p>
        {remaining.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {remaining.map((candidate) => (
              <CandidateCard key={candidate.id} candidate={candidate} />
            ))}
          </div>
        ) : (
          <p>
            Every retained candidate is already shown in the Review Portfolio.
          </p>
        )}
      </section>
    </main>
  );
}
