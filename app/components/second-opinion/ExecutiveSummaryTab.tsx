import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import {
  AlertTriangleIcon,
  BeakerIcon,
  HeartPulseIcon,
  MessageCircleQuestionIcon,
  SparklesIcon,
  StethoscopeIcon,
} from "lucide-react";
import { Streamdown } from "streamdown";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { ConfidenceBadge } from "./utils";

export function ExecutiveSummaryTab({
  report,
  onNavigate,
}: {
  report: SecondOpinionPayload;
  onNavigate?: (tab: string) => void;
}) {
  // Navigation items for quick access
  const navigationItems = [
    { icon: BeakerIcon, label: "Diagnosis Review", tab: "diagnosis" },
    { icon: SparklesIcon, label: "Treatment Options", tab: "treatment" },
    { icon: AlertTriangleIcon, label: "Critical Issues", tab: "critical" },
    { icon: MessageCircleQuestionIcon, label: "Action Plan", tab: "actions" },
    { icon: HeartPulseIcon, label: "Candid Assessment", tab: "candid" },
  ];

  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {/* Overall Confidence Card */}
      <Card className="border-primary/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StethoscopeIcon className="size-5" />
            Independent Second Opinion
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-2 break-words font-medium text-sm">
                Overall Confidence:
              </p>
              <ConfidenceBadge confidence={report.overallConfidence} />
            </div>
            <div className="text-right">
              <p className="mb-2 break-words font-medium text-sm">
                Diagnostic Certainty:
              </p>
              <div className="inline-block break-words rounded-md border px-3 py-1 font-medium text-sm capitalize">
                {report.diagnosticCertainty.assessment.replace(/_/g, " ")}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Executive Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Executive Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="[&>*]:overflow-wrap-anywhere break-words text-base leading-relaxed [&>*]:break-words">
            <Streamdown>{report.executiveSummary}</Streamdown>
          </div>
        </CardContent>
      </Card>

      {/* Key Takeaways */}
      {report.keyTakeaways.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Key Takeaways</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {report.keyTakeaways.map((takeaway) => (
                <li
                  key={takeaway.slice(0, 50)}
                  className="flex items-start gap-2 text-base"
                >
                  <span className="mt-1 font-bold text-primary">•</span>
                  <div className="[&>*]:overflow-wrap-anywhere break-words [&>*]:break-words">
                    <Streamdown>{takeaway}</Streamdown>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Quick Navigation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Report Sections</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 break-words text-muted-foreground text-sm">
            Click on any section below to jump to detailed information:
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => onNavigate?.(item.tab)}
                  className="flex items-center gap-3 rounded-lg border bg-card p-4 text-left transition-colors hover:bg-accent"
                >
                  <Icon className="size-5 text-primary" />
                  <span className="break-words font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">What This Report Contains</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <BeakerIcon className="size-4 text-purple-600" />
                <h4 className="break-words font-semibold text-sm">
                  Diagnostic Review
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {report.diagnosticCertainty.differentialDiagnoses.length}{" "}
                differential diagnoses,{" "}
                {report.diagnosticCertainty.recommendedTests.length} recommended
                tests
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-4 text-indigo-600" />
                <h4 className="break-words font-semibold text-sm">
                  Treatment Options
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {report.treatmentReview.alternativeOptions.length} alternative
                treatments,{" "}
                {report.treatmentReview.clinicalTrialMatching.length} clinical
                trial matches
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangleIcon className="size-4 text-amber-600" />
                <h4 className="break-words font-semibold text-sm">
                  Critical Issues
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {report.redFlags.length} red flags identified,{" "}
                {report.gapsIdentified.length} gaps in care noted
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <MessageCircleQuestionIcon className="size-4 text-blue-600" />
                <h4 className="break-words font-semibold text-sm">
                  Actionable Guidance
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {report.questionsForOncologist.length} questions for oncologist,{" "}
                {report.patientActions.length} patient actions
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Important Note */}
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
        <CardContent className="pt-6">
          <p className="break-words font-semibold text-sm">
            📋 This is an Independent Second Opinion
          </p>
          <p className="mt-2 break-words text-muted-foreground text-sm">
            This analysis provides a fresh, independent clinical perspective on
            your case. It is designed to help you ask better questions and make
            more informed decisions with your oncology team. Always discuss the
            contents of this report with your doctors before making treatment
            changes.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
