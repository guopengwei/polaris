import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import { BeakerIcon, ClipboardCheckIcon, FlaskConicalIcon } from "lucide-react";
import { Streamdown } from "streamdown";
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
  const assessmentVariants = {
    high: { className: "text-green-600", label: "High Certainty" },
    moderate: { className: "text-amber-600", label: "Moderate Certainty" },
    needs_verification: {
      className: "text-red-600",
      label: "Needs Verification",
    },
  };

  const fallbackAssessment = {
    className: "text-muted-foreground",
    label: "Assessment unavailable",
  };

  const assessmentConfig =
    assessmentVariants[report.diagnosticCertainty.assessment] ??
    fallbackAssessment;

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Diagnostic Certainty Assessment */}
      <SectionCard
        title="Diagnostic Certainty Assessment"
        icon={<BeakerIcon className="size-5 text-purple-600" />}
      >
        <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
          <div className="min-w-0 flex-1">
            <p className="mb-2 font-medium text-sm">Assessment:</p>
            <p
              className={`font-semibold text-lg ${assessmentConfig.className}`}
            >
              {assessmentConfig.label}
            </p>
          </div>
          <div className="flex-shrink-0 sm:text-right">
            <p className="mb-2 font-medium text-sm">Confidence Level:</p>
            <ConfidenceBadge
              confidence={report.diagnosticCertainty.confidence}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="break-words font-medium text-sm">Explanation:</p>
          <div className="[&>*]:overflow-wrap-anywhere break-words text-muted-foreground text-sm leading-relaxed [&>*]:break-words">
            <Streamdown>{report.diagnosticCertainty.explanation}</Streamdown>
          </div>
        </div>

        <div className="space-y-2">
          <p className="break-words font-medium text-sm">
            Diagnostic Data Quality:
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
          title="Differential Diagnoses"
          icon={<FlaskConicalIcon className="size-5 text-indigo-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              Understanding Differential Diagnoses:
            </p>
            <p className="mt-1 break-words">
              These are alternative conditions that could potentially explain
              your symptoms or findings. The likelihood indicates how probable
              each alternative is based on available data. Discuss these with
              your oncologist if you have concerns.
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
          title="Recommended Additional Tests"
          icon={<ClipboardCheckIcon className="size-5 text-emerald-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              Why Additional Tests Matter:
            </p>
            <p className="mt-1 break-words">
              These tests could provide additional diagnostic certainty, guide
              treatment selection, or rule out alternative diagnoses. Tests are
              prioritized by urgency. Discuss with your oncologist which tests
              are appropriate for your situation.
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
            title="Diagnostic Assessment Summary"
            icon={<ClipboardCheckIcon className="size-5 text-green-600" />}
          >
            <div className="rounded-lg border-green-500 border-l-4 bg-green-50 p-4 dark:bg-green-950">
              <p className="break-words font-semibold text-green-900 text-sm dark:text-green-100">
                ✓ Strong Diagnostic Foundation
              </p>
              <p className="mt-2 break-words text-green-800 text-sm dark:text-green-200">
                The diagnosis appears well-established with high certainty based
                on available data. No significant alternative diagnoses or
                additional testing gaps were identified.
              </p>
            </div>
          </SectionCard>
        )}
    </div>
  );
}
