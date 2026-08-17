import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import {
  AlertTriangleIcon,
  BeakerIcon,
  MessageCircleQuestionIcon,
  SparklesIcon,
  StethoscopeIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { useTranslations } from "~/lib/i18n/context";
import { ConfidenceBadge } from "./utils";

export function ExecutiveSummaryTab({
  report,
  showAssessmentSummary = true,
}: {
  report: SecondOpinionPayload;
  showAssessmentSummary?: boolean;
}) {
  const t = useTranslations().dashboard.secondOpinionPage.report;
  const assessmentLabels = {
    high: t.diagnosticReview.assessment.high,
    moderate: t.diagnosticReview.assessment.moderate,
    needs_verification: t.diagnosticReview.assessment.needsVerification,
    not_assessed: t.diagnosticReview.assessment.unavailable,
  };

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {showAssessmentSummary ? (
        <Card className="border-primary/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StethoscopeIcon className="size-5" />
              {t.executiveSummary.headerTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="mb-2 break-words font-medium text-sm">
                  {t.executiveSummary.labels.overallConfidence}
                </p>
                <ConfidenceBadge confidence={report.overallConfidence} />
              </div>
              <div className="text-right">
                <p className="mb-2 break-words font-medium text-sm">
                  {t.executiveSummary.labels.diagnosticCertainty}
                </p>
                <div className="inline-block break-words rounded-md border px-3 py-1 font-medium text-sm capitalize">
                  {assessmentLabels[report.diagnosticCertainty.assessment] ??
                    report.diagnosticCertainty.assessment.replace(/_/g, " ")}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Executive Summary */}
      <Card>
        <CardHeader>
          <CardTitle>
            {t.executiveSummary.sections.executiveSummaryTitle}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Markdown className="text-base leading-relaxed">
            {report.executiveSummary}
          </Markdown>
        </CardContent>
      </Card>

      {/* Key Takeaways */}
      {report.keyTakeaways.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              {t.executiveSummary.sections.keyTakeawaysTitle}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {report.keyTakeaways.map((takeaway) => (
                <li
                  key={takeaway.slice(0, 50)}
                  className="flex items-start gap-2 text-base"
                >
                  <span className="mt-1 font-bold text-primary">•</span>
                  <Markdown className="text-base">{takeaway}</Markdown>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Summary Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t.executiveSummary.sections.reportContainsTitle}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <BeakerIcon className="size-4 text-purple-600" />
                <h4 className="break-words font-semibold text-sm">
                  {t.executiveSummary.sections.diagnosticReviewTitle}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t.executiveSummary.stats.diagnosticTemplate
                  .replace(
                    "{differentials}",
                    String(
                      report.diagnosticCertainty.differentialDiagnoses.length,
                    ),
                  )
                  .replace(
                    "{tests}",
                    String(report.diagnosticCertainty.recommendedTests.length),
                  )}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-4 text-indigo-600" />
                <h4 className="break-words font-semibold text-sm">
                  {t.executiveSummary.sections.treatmentOptionsTitle}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t.executiveSummary.stats.treatmentTemplate
                  .replace(
                    "{alternatives}",
                    String(report.treatmentReview.alternativeOptions.length),
                  )
                  .replace(
                    "{trials}",
                    String(report.treatmentReview.clinicalTrialMatching.length),
                  )}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangleIcon className="size-4 text-amber-600" />
                <h4 className="break-words font-semibold text-sm">
                  {t.executiveSummary.sections.criticalIssuesTitle}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t.executiveSummary.stats.criticalTemplate
                  .replace("{redFlags}", String(report.redFlags.length))
                  .replace("{gaps}", String(report.gapsIdentified.length))}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <MessageCircleQuestionIcon className="size-4 text-info" />
                <h4 className="break-words font-semibold text-sm">
                  {t.executiveSummary.sections.actionableGuidanceTitle}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t.executiveSummary.stats.actionableTemplate
                  .replace(
                    "{questions}",
                    String(report.questionsForOncologist.length),
                  )
                  .replace("{actions}", String(report.patientActions.length))}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Important Note */}
      <Card className="border-blue-200 bg-info/5 dark:border-blue-900 dark:bg-blue-950">
        <CardContent className="pt-6">
          <p className="break-words font-semibold text-sm">
            {t.executiveSummary.disclaimer.title}
          </p>
          <p className="mt-2 break-words text-muted-foreground text-sm">
            {t.executiveSummary.disclaimer.description}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
