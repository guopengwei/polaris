import type { GuidelineAnalysisPayload } from "@workers/guideline/shared";
import {
  ActivityIcon,
  AlertTriangleIcon,
  AppleIcon,
  FileTextIcon,
  FlaskConicalIcon,
  MessageCircleQuestionIcon,
  PillIcon,
} from "lucide-react";
import { Streamdown } from "streamdown";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";

export function ExecutiveSummaryTab({
  report,
  onNavigate,
}: {
  report: GuidelineAnalysisPayload;
  onNavigate?: (tab: string) => void;
}) {
  const assessmentVariants = {
    compliant: { variant: "default" as const, label: "Compliant" },
    partially_compliant: {
      variant: "secondary" as const,
      label: "Partially Compliant",
    },
    needs_optimization: {
      variant: "outline" as const,
      label: "Needs Optimization",
    },
    critical_gaps: { variant: "destructive" as const, label: "Critical Gaps" },
  };

  const assessmentConfig = assessmentVariants[report.overallAssessment];

  // Navigation links for quick access
  const navigationItems = [
    { icon: ActivityIcon, label: "Diagnosis", tab: "diagnosis" },
    { icon: PillIcon, label: "Treatment", tab: "treatment" },
    { icon: AlertTriangleIcon, label: "Safety", tab: "toxicity" },
    { icon: AppleIcon, label: "Lifestyle", tab: "holistic" },
    { icon: MessageCircleQuestionIcon, label: "Questions", tab: "questions" },
  ];

  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {/* Overall Assessment Card */}
      <Card className="border-primary/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileTextIcon className="size-5" />
            Overall Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-2 break-words font-medium text-sm">
                NCCN Compliance Status:
              </p>
              <Badge variant={assessmentConfig.variant} className="text-base">
                {assessmentConfig.label}
              </Badge>
            </div>
            <div className="text-right">
              <p className="mb-2 break-words font-medium text-sm">
                Compliance Score:
              </p>
              <p className="break-words font-bold text-3xl">
                {report.complianceScore}%
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="break-words text-muted-foreground">
                Score Visualization:
              </span>
              <span className="break-words font-medium">
                {report.complianceScore}%
              </span>
            </div>
            <Progress value={report.complianceScore} className="h-3" />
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

      {/* Key Insights Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">What This Report Contains</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <ActivityIcon className="size-4 text-primary" />
                <h4 className="break-words font-semibold text-sm">
                  Precision Diagnosis
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                TNM staging, molecular profile, and identified data gaps
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <PillIcon className="size-4 text-primary" />
                <h4 className="break-words font-semibold text-sm">
                  Treatment Strategy
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                Evidence-based treatment options, timeline, and clinical trials
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangleIcon className="size-4 text-amber-600" />
                <h4 className="break-words font-semibold text-sm">
                  Toxicity Management
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                Side effect profiles and pre-treatment preparation steps
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <AppleIcon className="size-4 text-emerald-600" />
                <h4 className="break-words font-semibold text-sm">
                  Holistic Care
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                Nutrition strategies, supplement interactions, and family
                considerations
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <MessageCircleQuestionIcon className="size-4 text-primary" />
                <h4 className="break-words font-semibold text-sm">
                  Doctor Questions
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                Prioritized questions tailored to your specific situation
              </p>
            </div>

            {report.treatmentStrategy.clinicalTrialKeywords.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <FlaskConicalIcon className="size-4 text-primary" />
                  <h4 className="break-words font-semibold text-sm">
                    Clinical Trials
                  </h4>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {report.treatmentStrategy.clinicalTrialKeywords.length} trial
                  matching keyword
                  {report.treatmentStrategy.clinicalTrialKeywords.length === 1
                    ? ""
                    : "s"}{" "}
                  identified
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Important Note */}
      <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
        <CardContent className="pt-6">
          <p className="break-words font-semibold text-sm">
            📋 This Report is Designed for Empowerment
          </p>
          <p className="mt-2 break-words text-muted-foreground text-sm">
            This comprehensive analysis is meant to help you understand your
            diagnosis and treatment options in depth. It is not a substitute for
            professional medical advice. Always discuss the contents of this
            report with your oncology team before making any treatment
            decisions.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
