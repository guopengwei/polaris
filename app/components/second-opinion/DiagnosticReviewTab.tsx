import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { BeakerIcon, ClipboardCheckIcon, FlaskConicalIcon } from "lucide-react";
import { Streamdown } from "streamdown";
import { useTranslations } from "~/lib/i18n/context";
import {
  ConfidenceBadge,
  DifferentialDiagnosisTable,
  InfoCallout,
  RecommendedTestsTable,
  SectionCard,
} from "./utils";

export function DiagnosticReviewTab({
  report,
}: {
  report: SecondOpinionPayload;
}) {
  const t =
    useTranslations().dashboard.secondOpinionPage.report.diagnosticReview;
  const assessmentVariants = {
    high: { className: "text-green-600", label: t.assessment.high },
    moderate: { className: "text-amber-600", label: t.assessment.moderate },
    needs_verification: {
      className: "text-red-600",
      label: t.assessment.needsVerification,
    },
  };

  const fallbackAssessment = {
    className: "text-muted-foreground",
    label: t.assessment.unavailable,
  };

  const assessmentConfig =
    assessmentVariants[report.diagnosticCertainty.assessment] ??
    fallbackAssessment;

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Diagnostic Certainty Assessment */}
      <SectionCard
        title={t.titles.certaintyAssessment}
        icon={<BeakerIcon className="size-5 text-purple-600" />}
      >
        <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
          <div className="min-w-0 flex-1">
            <p className="mb-2 font-medium text-sm">{t.labels.assessment}</p>
            <p
              className={`font-semibold text-lg ${assessmentConfig.className}`}
            >
              {assessmentConfig.label}
            </p>
          </div>
          <div className="flex-shrink-0 sm:text-right">
            <p className="mb-2 font-medium text-sm">{t.labels.confidence}</p>
            <ConfidenceBadge
              confidence={report.diagnosticCertainty.confidence}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="break-words font-medium text-sm">
            {t.labels.explanation}
          </p>
          <div className="[&>*]:overflow-wrap-anywhere break-words text-muted-foreground text-sm leading-relaxed [&>*]:break-words">
            <Streamdown>{report.diagnosticCertainty.explanation}</Streamdown>
          </div>
        </div>

        <div className="space-y-2">
          <p className="break-words font-medium text-sm">
            {t.labels.diagnosticDataQuality}
          </p>
          <div className="[&>*]:overflow-wrap-anywhere break-words text-muted-foreground text-sm [&>*]:break-words">
            <Streamdown>
              {report.diagnosticCertainty.diagnosticQuality}
            </Streamdown>
          </div>
        </div>
      </SectionCard>

      {/* Differential Diagnoses */}
      {report.diagnosticCertainty.differentialDiagnoses.length > 0 && (
        <SectionCard
          title={t.titles.differentialDiagnoses}
          icon={<FlaskConicalIcon className="size-5 text-indigo-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t.differentialDiagnoses.calloutTitle}
            </p>
            <p className="mt-1 break-words">
              {t.differentialDiagnoses.calloutDescription}
            </p>
          </InfoCallout>

          <DifferentialDiagnosisTable
            diagnoses={report.diagnosticCertainty.differentialDiagnoses}
          />
        </SectionCard>
      )}

      {/* Recommended Additional Tests */}
      {report.diagnosticCertainty.recommendedTests.length > 0 && (
        <SectionCard
          title={t.titles.recommendedTests}
          icon={<ClipboardCheckIcon className="size-5 text-emerald-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t.recommendedTests.calloutTitle}
            </p>
            <p className="mt-1 break-words">
              {t.recommendedTests.calloutDescription}
            </p>
          </InfoCallout>

          <RecommendedTestsTable
            tests={report.diagnosticCertainty.recommendedTests}
          />
        </SectionCard>
      )}

      {/* When No Issues Found */}
      {report.diagnosticCertainty.differentialDiagnoses.length === 0 &&
        report.diagnosticCertainty.recommendedTests.length === 0 &&
        report.diagnosticCertainty.assessment === "high" && (
          <SectionCard
            title={t.titles.summary}
            icon={<ClipboardCheckIcon className="size-5 text-green-600" />}
          >
            <div className="rounded-lg border-green-500 border-l-4 bg-green-50 p-4 dark:bg-green-950">
              <p className="break-words font-semibold text-green-900 text-sm dark:text-green-100">
                {t.summary.goodTitle}
              </p>
              <p className="mt-2 break-words text-green-800 text-sm dark:text-green-200">
                {t.summary.goodDescription}
              </p>
            </div>
          </SectionCard>
        )}
    </div>
  );
}
