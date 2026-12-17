import { ChevronDownIcon } from "lucide-react";

import type { TrialsTranslations } from "~/components/dashboard/trials/use-trials-translations";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import type { TrialMatch } from "~/lib/services/clinical-trials.server";

export function TrialRelevanceReview({
  assessments,
  t,
}: {
  assessments: TrialMatch["criteriaAssessments"];
  t: TrialsTranslations;
}) {
  if (assessments.length === 0) return null;

  const labels = t.resultsExperience.evidence;
  return (
    <Collapsible className="group/relevance sm:col-span-2">
      <CollapsibleTrigger className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2 text-left font-semibold text-foreground text-xs outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none">
        <span>{t.detailModal.sections.eligibility}</span>
        <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
          <span className="tabular-nums">{assessments.length}</span>
          <ChevronDownIcon
            className="size-4 transition-transform duration-200 group-data-[state=open]/relevance:rotate-180 motion-reduce:transition-none"
            aria-hidden
          />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="space-y-1.5 pt-2">
          {assessments.map((assessment) => (
            <li
              key={`${assessment.criterionKind}:${assessment.criterion}:${assessment.result}`}
              className="rounded-md border border-border/60 p-2 text-xs"
            >
              <span className="font-medium">
                {assessment.criterionKind === "exclusion"
                  ? assessment.result === "met"
                    ? labels.exclusionMet
                    : assessment.result === "not_met"
                      ? labels.exclusionNotMet
                      : `${labels.exclusion}: ${labels.needsReview}`
                  : assessment.criterionKind === "inclusion"
                    ? assessment.result === "met"
                      ? labels.inclusionMet
                      : assessment.result === "not_met"
                        ? labels.inclusionNotMet
                        : `${labels.inclusion}: ${labels.needsReview}`
                    : assessment.result === "met"
                      ? t.detailModal.labels.criteriaMet
                      : assessment.result === "not_met"
                        ? t.detailModal.labels.criteriaNotMet
                        : t.detailModal.labels.criteriaUnclear}
              </span>{" "}
              <span className="text-muted-foreground">
                {assessment.criterion}
              </span>
              {assessment.missingInformation.length > 0 && (
                <p className="mt-1 text-amber-700 dark:text-amber-300">
                  {assessment.missingInformation.join("; ")}
                </p>
              )}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
