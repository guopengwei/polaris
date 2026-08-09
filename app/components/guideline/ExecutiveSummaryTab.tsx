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
import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { Progress } from "~/components/ui/progress";
import type { NccnGuidelineView } from "~/lib/guidelines/nccn-data.server";
import { useTranslations } from "~/lib/i18n/context";

export function ExecutiveSummaryTab({
  report,
  showReportContainsCard = true,
  guidelineReference,
}: {
  report: GuidelineAnalysisPayload;
  showReportContainsCard?: boolean;
  guidelineReference?: NccnGuidelineView | null;
}) {
  const translations = useTranslations();
  const t = translations.dashboard.guidelines.components.executiveSummary;
  const common = translations.common;
  const guidelineKeyPoints = guidelineReference?.sections.keyPoints;
  const guidelineGlossary = guidelineReference?.sections.glossary;
  const guidelineReferenceSections =
    guidelineReference?.referenceSections.filter(
      (section) =>
        section.heading !== guidelineKeyPoints?.heading &&
        section.heading !== guidelineGlossary?.heading,
    ) ?? [];
  const guidelineMeta = (() => {
    if (!guidelineReference) return null;
    if (guidelineReference.version && guidelineReference.updatedAt) {
      return `Version ${guidelineReference.version} (${guidelineReference.updatedAt})`;
    }
    if (guidelineReference.version) {
      return `Version ${guidelineReference.version}`;
    }
    return guidelineReference.updatedAt ?? null;
  })();

  const assessmentVariants = {
    compliant: {
      variant: "default" as const,
      label: t.assessment.compliant,
    },
    partially_compliant: {
      variant: "secondary" as const,
      label: t.assessment.partiallyCompliant,
    },
    needs_optimization: {
      variant: "outline" as const,
      label: t.assessment.needsOptimization,
    },
    critical_gaps: {
      variant: "destructive" as const,
      label: t.assessment.criticalGaps,
    },
    insufficient_evidence: {
      variant: "outline" as const,
      label: common.messages.unknown,
    },
    not_assessed: {
      variant: "outline" as const,
      label: common.messages.unknown,
    },
  };

  const assessmentConfig = assessmentVariants[report.overallAssessment] ?? {
    variant: "outline" as const,
    label: common.messages.unknown,
  };

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Overall Assessment Card */}
      <Card className="border-primary/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileTextIcon className="size-5" />
            {t.overallAssessment.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="mb-2 break-words font-medium text-sm">
                {t.overallAssessment.statusLabel}
              </p>
              <Badge variant={assessmentConfig.variant} className="text-base">
                {assessmentConfig.label}
              </Badge>
            </div>
            {report.complianceScore !== null && (
              <div className="text-right">
                <p className="mb-2 break-words font-medium text-sm">
                  {t.overallAssessment.scoreLabel}
                </p>
                <p className="break-words font-bold text-3xl">
                  {report.complianceScore}%
                </p>
              </div>
            )}
          </div>

          {report.complianceScore !== null && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="break-words text-muted-foreground">
                  {t.overallAssessment.scoreVisualization}
                </span>
                <span className="break-words font-medium">
                  {report.complianceScore}%
                </span>
              </div>
              <Progress value={report.complianceScore} className="h-3" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Executive Summary */}
      <Card>
        <CardHeader>
          <CardTitle>{t.summary.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <Markdown className="[&>*]:overflow-wrap-anywhere text-base leading-relaxed">
            {report.executiveSummary}
          </Markdown>
        </CardContent>
      </Card>

      {(guidelineKeyPoints ||
        guidelineGlossary ||
        guidelineReferenceSections.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>{guidelineReference?.title}</CardTitle>
            {guidelineMeta ? (
              <CardDescription>{guidelineMeta}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            {guidelineKeyPoints ? (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">
                  {guidelineKeyPoints.heading}
                </h4>
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
                  {guidelineKeyPoints.content}
                </Markdown>
              </div>
            ) : null}
            {guidelineGlossary ? (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">
                  {guidelineGlossary.heading}
                </h4>
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
                  {guidelineGlossary.content}
                </Markdown>
              </div>
            ) : null}
            {guidelineReferenceSections.slice(0, 4).map((section) => (
              <div key={section.heading} className="space-y-2">
                <h4 className="font-semibold text-sm">{section.heading}</h4>
                <Markdown className="[&>*]:overflow-wrap-anywhere line-clamp-6 space-y-2 text-muted-foreground">
                  {section.content}
                </Markdown>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {showReportContainsCard && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.insights.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <ActivityIcon className="size-4 text-primary" />
                  <h4 className="break-words font-semibold text-sm">
                    {t.insights.diagnosis.title}
                  </h4>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {t.insights.diagnosis.description}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <PillIcon className="size-4 text-primary" />
                  <h4 className="break-words font-semibold text-sm">
                    {t.insights.treatment.title}
                  </h4>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {t.insights.treatment.description}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <AlertTriangleIcon className="size-4 text-amber-600" />
                  <h4 className="break-words font-semibold text-sm">
                    {t.insights.toxicity.title}
                  </h4>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {t.insights.toxicity.description}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <AppleIcon className="size-4 text-emerald-600" />
                  <h4 className="break-words font-semibold text-sm">
                    {t.insights.holistic.title}
                  </h4>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {t.insights.holistic.description}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <MessageCircleQuestionIcon className="size-4 text-primary" />
                  <h4 className="break-words font-semibold text-sm">
                    {t.insights.questions.title}
                  </h4>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {t.insights.questions.description}
                </p>
              </div>

              {report.treatmentStrategy.clinicalTrialKeywords.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <FlaskConicalIcon className="size-4 text-primary" />
                    <h4 className="break-words font-semibold text-sm">
                      {t.insights.trials.title}
                    </h4>
                  </div>
                  <p className="break-words text-muted-foreground text-sm">
                    {report.treatmentStrategy.clinicalTrialKeywords.length}{" "}
                    {report.treatmentStrategy.clinicalTrialKeywords.length === 1
                      ? t.insights.trials.keywordSingular
                      : t.insights.trials.keywordPlural}{" "}
                    {t.insights.trials.identified}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Important Note */}
      <Card className="border-blue-200 bg-info/5 dark:border-blue-900 dark:bg-blue-950">
        <CardContent className="pt-6">
          <p className="break-words font-semibold text-sm">
            {t.disclaimer.title}
          </p>
          <p className="mt-2 break-words text-muted-foreground text-sm">
            {t.disclaimer.description}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
