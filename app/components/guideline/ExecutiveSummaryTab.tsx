import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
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
import { useTranslations } from "~/lib/i18n/context";

export function ExecutiveSummaryTab({
  report,
}: {
  report: GuidelineAnalysisPayload;
}) {
  const t = useTranslations().dashboard.guidelines.components.executiveSummary;

  const assessmentVariants = {
    compliant: {
      variant: "default" as const,
      label: t?.assessment?.compliant ?? "Compliant",
    },
    partially_compliant: {
      variant: "secondary" as const,
      label: t?.assessment?.partiallyCompliant ?? "Partially Compliant",
    },
    needs_optimization: {
      variant: "outline" as const,
      label: t?.assessment?.needsOptimization ?? "Needs Optimization",
    },
    critical_gaps: {
      variant: "destructive" as const,
      label: t?.assessment?.criticalGaps ?? "Critical Gaps",
    },
  };

  const assessmentConfig = assessmentVariants[report.overallAssessment];

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Overall Assessment Card */}
      <Card className="border-primary/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileTextIcon className="size-5" />
            {t?.overallAssessment?.title ?? "Overall Assessment"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-2 break-words font-medium text-sm">
                {t?.overallAssessment?.statusLabel ?? "NCCN Compliance Status:"}
              </p>
              <Badge variant={assessmentConfig.variant} className="text-base">
                {assessmentConfig.label}
              </Badge>
            </div>
            <div className="text-right">
              <p className="mb-2 break-words font-medium text-sm">
                {t?.overallAssessment?.scoreLabel ?? "Compliance Score:"}
              </p>
              <p className="break-words font-bold text-3xl">
                {report.complianceScore}%
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="break-words text-muted-foreground">
                {t?.overallAssessment?.scoreVisualization ??
                  "Score Visualization:"}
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
          <CardTitle>{t?.summary?.title ?? "Executive Summary"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="[&>*]:overflow-wrap-anywhere break-words text-base leading-relaxed [&>*]:break-words">
            <Streamdown>{report.executiveSummary}</Streamdown>
          </div>
        </CardContent>
      </Card>

      {/* Key Insights Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t?.insights?.title ?? "What This Report Contains"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <ActivityIcon className="size-4 text-primary" />
                <h4 className="break-words font-semibold text-sm">
                  {t?.insights?.diagnosis?.title ?? "Precision Diagnosis"}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t?.insights?.diagnosis?.description ??
                  "TNM staging, molecular profile, and identified data gaps"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <PillIcon className="size-4 text-primary" />
                <h4 className="break-words font-semibold text-sm">
                  {t?.insights?.treatment?.title ?? "Treatment Strategy"}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t?.insights?.treatment?.description ??
                  "Evidence-based treatment options, timeline, and clinical trials"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <AlertTriangleIcon className="size-4 text-amber-600" />
                <h4 className="break-words font-semibold text-sm">
                  {t?.insights?.toxicity?.title ?? "Toxicity Management"}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t?.insights?.toxicity?.description ??
                  "Side effect profiles and pre-treatment preparation steps"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <AppleIcon className="size-4 text-emerald-600" />
                <h4 className="break-words font-semibold text-sm">
                  {t?.insights?.holistic?.title ?? "Holistic Care"}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t?.insights?.holistic?.description ??
                  "Nutrition strategies, supplement interactions, and family considerations"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <MessageCircleQuestionIcon className="size-4 text-primary" />
                <h4 className="break-words font-semibold text-sm">
                  {t?.insights?.questions?.title ?? "Doctor Questions"}
                </h4>
              </div>
              <p className="break-words text-muted-foreground text-sm">
                {t?.insights?.questions?.description ??
                  "Prioritized questions tailored to your specific situation"}
              </p>
            </div>

            {report.treatmentStrategy.clinicalTrialKeywords.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <FlaskConicalIcon className="size-4 text-primary" />
                  <h4 className="break-words font-semibold text-sm">
                    {t?.insights?.trials?.title ?? "Clinical Trials"}
                  </h4>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {report.treatmentStrategy.clinicalTrialKeywords.length}{" "}
                  {report.treatmentStrategy.clinicalTrialKeywords.length === 1
                    ? (t?.insights?.trials?.keywordSingular ??
                      "trial matching keyword")
                    : (t?.insights?.trials?.keywordPlural ??
                      "trial matching keywords")}{" "}
                  {t?.insights?.trials?.identified ?? "identified"}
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
            {t?.disclaimer?.title ??
              "📋 This Report is Designed for Empowerment"}
          </p>
          <p className="mt-2 break-words text-muted-foreground text-sm">
            {t?.disclaimer?.description ??
              "This comprehensive analysis is meant to help you understand your diagnosis and treatment options in depth. It is not a substitute for professional medical advice. Always discuss the contents of this report with your oncology team before making any treatment decisions."}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
