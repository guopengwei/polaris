import { useTranslations } from "~/lib/i18n/context";
import type { TrialAssessmentPreview } from "~/lib/services/trial-assessment-preview.server";

export function TrialAssessmentProgress({
  preview,
}: {
  preview?: TrialAssessmentPreview | null;
}) {
  const copy = useTranslations().dashboard.trials.resultsExperience.execution;
  if (!preview) return null;
  return (
    <section
      className="mx-auto w-full max-w-6xl space-y-3 rounded-lg border bg-muted/20 p-4"
      aria-label={copy.partialHeading}
    >
      <h2 className="font-semibold">{copy.partialHeading}</h2>
      <p role="status" aria-live="polite">
        {copy.assessedTemplate
          .replace("{count}", String(preview.assessed))
          .replace("{total}", String(preview.total))}
      </p>
      <p className="text-muted-foreground text-sm">{copy.partialNotice}</p>
      <ul className="space-y-2">
        {preview.candidates.map((candidate) => (
          <li key={candidate.nctId}>
            <details className="rounded-md border bg-background p-3">
              <summary className="cursor-pointer font-medium">
                {candidate.title} · {candidate.nctId}
              </summary>
              <p className="mt-2 text-sm">{candidate.rationale}</p>
              {candidate.missingInformation.length ? (
                <ul className="mt-2 list-inside list-disc text-sm">
                  {Array.from(new Set(candidate.missingInformation)).map(
                    (item) => (
                      <li key={item}>{item}</li>
                    ),
                  )}
                </ul>
              ) : null}
              <a
                className="mt-2 inline-block text-link underline"
                href={`https://clinicaltrials.gov/study/${encodeURIComponent(candidate.nctId)}`}
                target="_blank"
                rel="noreferrer"
              >
                {candidate.nctId}
              </a>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
