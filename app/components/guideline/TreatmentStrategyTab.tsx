import type { TreatmentStrategySection } from "@workers/guideline/types";
import {
  CalendarClockIcon,
  FlaskConicalIcon,
  GitBranchIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { useTranslations } from "~/lib/i18n/context";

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
  const t = useTranslations().dashboard.guidelines.components.treatmentStrategy;

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Decision Tree (Treatment Options) */}
      <SectionCard
        title={t?.decisionTree?.title ?? "Treatment Decision Tree"}
        icon={<GitBranchIcon className="size-5 text-primary" />}
      >
        {strategy.decisionTree.length > 0 ? (
          <>
            <InfoCallout>
              <p className="break-words font-semibold">
                {t?.decisionTree?.understanding ??
                  "Understanding Treatment Paths:"}
              </p>
              <p className="mt-1 break-words">
                {t?.decisionTree?.understandingDesc ??
                  "The NCCN guidelines offer multiple treatment approaches. Each path below represents a valid treatment strategy with different considerations. Discuss with your oncologist which path is best for your specific situation."}
              </p>
            </InfoCallout>

            <div className="grid min-w-0 gap-4 md:grid-cols-1 lg:grid-cols-2">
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
            {t?.decisionTree?.notAvailable ??
              "Treatment decision tree not available. Please discuss treatment options with your oncologist."}
          </p>
        )}
      </SectionCard>

      {/* Visual Timeline */}
      <SectionCard
        title={t?.timeline?.title ?? "Treatment Timeline"}
        icon={<CalendarClockIcon className="size-5 text-primary" />}
      >
        {strategy.visualTimeline.length > 0 ? (
          <>
            <InfoCallout>
              <p className="break-words font-semibold">
                {t?.timeline?.phases ?? "Treatment Phases:"}
              </p>
              <p className="mt-1 break-words">
                {t?.timeline?.phasesDesc ??
                  "This timeline shows the expected sequence of care and estimated duration for each phase. Actual timelines may vary based on your response to treatment and side effects."}
              </p>
            </InfoCallout>

            <TreatmentTimeline phases={strategy.visualTimeline} />
          </>
        ) : (
          <p className="break-words text-muted-foreground text-sm">
            {t?.timeline?.notAvailable ?? "Treatment timeline not available"}
          </p>
        )}
      </SectionCard>

      {/* Clinical Trial Matching */}
      {strategy.clinicalTrialKeywords.length > 0 && (
        <SectionCard
          title={t?.trials?.title ?? "Clinical Trial Matching"}
          icon={<FlaskConicalIcon className="size-5 text-primary" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t?.trials?.howToFind ?? "How to Find Relevant Trials:"}
            </p>
            <p className="mt-1 break-words">
              {t?.trials?.howToFindDescPrefix ??
                "Use these keywords to search "}{" "}
              <a
                href="https://clinicaltrials.gov"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline"
              >
                ClinicalTrials.gov
              </a>{" "}
              {t?.trials?.howToFindDescSuffix ??
                "or ask your oncologist about trials that match your specific mutations."}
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
                    {t?.trials?.keywords ?? "Search Keywords:"}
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
