import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import {
  CheckCircle2Icon,
  FlaskConicalIcon,
  PillIcon,
  SparklesIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Markdown } from "~/components/ui/markdown";
import { useTranslations } from "~/lib/i18n/context";
import {
  ClinicalTrialCard,
  InfoCallout,
  SectionCard,
  TreatmentOptionCard,
} from "./utils";

export function TreatmentOptionsTab({
  report,
}: {
  report: SecondOpinionPayload;
}) {
  const { dashboard, common } = useTranslations();
  const t = dashboard.secondOpinionPage.report.treatmentOptions;
  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Current Approach Assessment */}
      <SectionCard
        title={t.titles.currentApproachAssessment}
        icon={<CheckCircle2Icon className="size-5 text-emerald-600" />}
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 break-words font-medium text-sm">
              {t.labels.assessment}
            </p>
            <Markdown className="text-muted-foreground">
              {report.treatmentReview.currentApproachAssessment}
            </Markdown>
          </div>

          <div>
            <p className="mb-2 break-words font-medium text-sm">
              {t.labels.alignmentWithStandards}
            </p>
            <Markdown className="text-muted-foreground">
              {report.treatmentReview.alignmentWithStandards}
            </Markdown>
          </div>
        </div>
      </SectionCard>

      {/* Alternative Treatment Options */}
      {report.treatmentReview.alternativeOptions.length > 0 && (
        <SectionCard
          title={t.titles.alternativeOptions}
          icon={<PillIcon className="size-5 text-info" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t.alternativeOptions.calloutTitle}
            </p>
            <p className="mt-1 break-words">
              {t.alternativeOptions.calloutDescription}
            </p>
          </InfoCallout>

          <div className="grid min-w-0 gap-4 md:grid-cols-1 lg:grid-cols-2">
            {report.treatmentReview.alternativeOptions.map((option) => (
              <TreatmentOptionCard
                key={`${option.name}-${option.confidence}`}
                treatment={option}
              />
            ))}
          </div>
        </SectionCard>
      )}

      {/* Clinical Trial Matching */}
      {report.treatmentReview.clinicalTrialMatching.length > 0 && (
        <SectionCard
          title={t.titles.clinicalTrials}
          icon={<FlaskConicalIcon className="size-5 text-indigo-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t.clinicalTrials.calloutTitle}
            </p>
            <p className="mt-1 break-words">
              {t.clinicalTrials.calloutBeforeLink}{" "}
              <a
                href="https://clinicaltrials.gov"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline"
              >
                {common.sources.clinicalTrialsGov}
              </a>{" "}
              {t.clinicalTrials.calloutAfterLink}
            </p>
          </InfoCallout>

          <div className="grid min-w-0 gap-4 md:grid-cols-1 lg:grid-cols-2">
            {report.treatmentReview.clinicalTrialMatching.map((trial) => (
              <ClinicalTrialCard key={trial.indication} trial={trial} />
            ))}
          </div>
        </SectionCard>
      )}

      {/* Emerging Therapies */}
      {report.treatmentReview.emergingTherapies.length > 0 && (
        <SectionCard
          title={t.titles.emergingTherapies}
          icon={<SparklesIcon className="size-5 text-purple-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t.emergingTherapies.calloutTitle}
            </p>
            <p className="mt-1 break-words">
              {t.emergingTherapies.calloutDescription}
            </p>
          </InfoCallout>

          <div className="space-y-4">
            {report.treatmentReview.emergingTherapies.map((therapy) => (
              <div
                key={`${therapy.therapy}-${therapy.status}`}
                className="space-y-2 rounded-lg border bg-card p-4"
              >
                <div className="flex items-center gap-2">
                  <h4 className="break-words font-semibold">
                    {therapy.therapy}
                  </h4>
                  <Badge variant="outline">{therapy.status}</Badge>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {therapy.relevance}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* When No Alternatives Found */}
      {report.treatmentReview.alternativeOptions.length === 0 &&
        report.treatmentReview.clinicalTrialMatching.length === 0 &&
        report.treatmentReview.emergingTherapies.length === 0 && (
          <SectionCard
            title={t.titles.summary}
            icon={<CheckCircle2Icon className="size-5 text-success" />}
          >
            <div className="rounded-lg border-green-500 border-l-4 bg-success/5 p-4 dark:bg-green-950">
              <p className="break-words font-semibold text-sm text-success-foreground dark:text-green-100">
                {t.summary.goodTitle}
              </p>
              <p className="mt-2 break-words text-sm text-success-foreground dark:text-green-200">
                {t.summary.goodDescription}
              </p>
            </div>
          </SectionCard>
        )}
    </div>
  );
}
