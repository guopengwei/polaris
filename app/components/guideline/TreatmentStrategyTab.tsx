import type { TreatmentStrategySection } from "@workers/guideline/shared";
import {
  CalendarClockIcon,
  FlaskConicalIcon,
  GitBranchIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";

import {
  InfoCallout,
  SectionCard,
  TreatmentPathCard,
  TreatmentTimeline,
} from "./utils";

export function TreatmentStrategyTab({
  strategy,
}: {
  strategy: TreatmentStrategySection;
}) {
  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {/* Decision Tree (Treatment Options) */}
      <SectionCard
        title="Treatment Decision Tree"
        icon={<GitBranchIcon className="size-5 text-primary" />}
      >
        {strategy.decisionTree.length > 0 ? (
          <>
            <InfoCallout>
              <p className="break-words font-semibold">
                Understanding Treatment Paths:
              </p>
              <p className="mt-1 break-words">
                The NCCN guidelines offer multiple treatment approaches. Each
                path below represents a valid treatment strategy with different
                considerations. Discuss with your oncologist which path is best
                for your specific situation.
              </p>
            </InfoCallout>

            <div className="grid max-w-full gap-4 overflow-hidden md:grid-cols-1 lg:grid-cols-2">
              {strategy.decisionTree.map((path, idx) => (
                <TreatmentPathCard
                  key={`${path.pathName}-${path.nccnCategory}-${idx}`}
                  path={path}
                />
              ))}
            </div>
          </>
        ) : (
          <p className="break-words text-muted-foreground text-sm">
            Treatment decision tree not available. Please discuss treatment
            options with your oncologist.
          </p>
        )}
      </SectionCard>

      {/* Visual Timeline */}
      <SectionCard
        title="Treatment Timeline"
        icon={<CalendarClockIcon className="size-5 text-primary" />}
      >
        {strategy.visualTimeline.length > 0 ? (
          <>
            <InfoCallout>
              <p className="break-words font-semibold">Treatment Phases:</p>
              <p className="mt-1 break-words">
                This timeline shows the expected sequence of care and estimated
                duration for each phase. Actual timelines may vary based on your
                response to treatment and side effects.
              </p>
            </InfoCallout>

            <TreatmentTimeline phases={strategy.visualTimeline} />
          </>
        ) : (
          <p className="break-words text-muted-foreground text-sm">
            Treatment timeline not available
          </p>
        )}
      </SectionCard>

      {/* Clinical Trial Matching */}
      {strategy.clinicalTrialKeywords.length > 0 && (
        <SectionCard
          title="Clinical Trial Matching"
          icon={<FlaskConicalIcon className="size-5 text-primary" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              How to Find Relevant Trials:
            </p>
            <p className="mt-1 break-words">
              Use these keywords to search{" "}
              <a
                href="https://clinicaltrials.gov"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline"
              >
                ClinicalTrials.gov
              </a>{" "}
              or ask your oncologist about trials that match your specific
              mutations.
            </p>
          </InfoCallout>

          <div className="space-y-4">
            {strategy.clinicalTrialKeywords.map((trial, idx) => (
              <div
                key={`${trial.mutation}-${trial.phase}-${idx}`}
                className="space-y-3 rounded-lg border bg-card p-4"
              >
                <div className="flex items-center gap-2">
                  <p className="break-words font-semibold">{trial.mutation}</p>
                  <Badge variant="outline">{trial.phase}</Badge>
                </div>

                <div>
                  <p className="mb-2 break-words font-medium text-sm">
                    Search Keywords:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {trial.keywords.map((keyword) => (
                      <Badge key={keyword} variant="secondary">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
