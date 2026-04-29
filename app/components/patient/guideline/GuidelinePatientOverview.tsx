import type {
  DoctorQuestion,
  GuidelineAnalysisPayload,
} from "@workers/guideline/types";
import {
  BookOpenCheckIcon,
  CheckCircle2Icon,
  HelpCircleIcon,
  ListTodoIcon,
} from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import type { NccnGuidelineView } from "~/lib/guidelines/nccn-data.server";
import { useTranslations } from "~/lib/i18n/context";

type GuidelinePatientOverviewProps = {
  report: GuidelineAnalysisPayload;
  onViewAllQuestions?: () => void;
  onShowClinicalDetails?: () => void;
  guidelineReference?: NccnGuidelineView | null;
};

const PRIORITY_ORDER: Record<DoctorQuestion["priority"], number> = {
  critical: 0,
  important: 1,
  helpful: 2,
};

export function GuidelinePatientOverview({
  report,
  onViewAllQuestions,
  onShowClinicalDetails,
  guidelineReference,
}: GuidelinePatientOverviewProps) {
  const {
    dashboard: { guidelines: tg },
  } = useTranslations();
  const t = tg.analysis.patientOverview;
  const guidelineKeyPoints = guidelineReference?.sections.keyPoints;
  const primaryGuidelineSection =
    guidelineKeyPoints ??
    guidelineReference?.sections.diseaseScope ??
    guidelineReference?.referenceSections[0];
  const guidelineMeta = (() => {
    if (!guidelineReference) return null;
    if (guidelineReference.version && guidelineReference.updatedAt) {
      return tg.versionWithDateTemplate
        .replace("{version}", guidelineReference.version)
        .replace("{date}", guidelineReference.updatedAt);
    }
    if (guidelineReference.version) {
      return tg.versionTemplate.replace(
        "{version}",
        guidelineReference.version,
      );
    }
    return guidelineReference.updatedAt ?? null;
  })();

  const topQuestions = [...report.questionsForDoctor]
    .sort(
      (left, right) =>
        PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority],
    )
    .slice(0, 5);

  const dataGaps = report.diagnosis.criticalDataGaps.slice(0, 3);
  const hasDataGaps = report.diagnosis.criticalDataGaps.length > 0;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.summaryTitle}</CardTitle>
          <CardDescription>{t.summaryDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="font-medium text-sm">
            {report.diagnosis.oneLineSummary}
          </p>
          <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
            {report.executiveSummary}
          </Markdown>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ListTodoIcon className="size-4" aria-hidden />
            {t.nextStepsTitle}
          </CardTitle>
          <CardDescription>{t.nextStepsDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <StepRow text={t.nextStepsBringToVisit} />
            <StepRow text={t.nextStepsUseQuestions} />

            {hasDataGaps ? (
              <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
                <p className="font-medium text-sm">{t.missingInfoTitle}</p>
                <ul className="space-y-2 text-sm">
                  {dataGaps.map((gap) => (
                    <li key={gap.missingTest} className="space-y-0.5">
                      <p className="font-medium">{gap.missingTest}</p>
                      <p className="text-amber-900/80 text-xs leading-relaxed dark:text-amber-100/80">
                        {gap.rationale}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.missingInfoNone}
              </p>
            )}
          </div>

          {onShowClinicalDetails ? (
            <Button variant="outline" size="sm" onClick={onShowClinicalDetails}>
              {t.openClinicalDetails}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <HelpCircleIcon className="size-4" aria-hidden />
            {t.questionsTitle}
          </CardTitle>
          <CardDescription>{t.questionsDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {topQuestions.length > 0 ? (
            <ol className="space-y-3 text-sm">
              {topQuestions.map((question, index) => (
                <li key={question.question} className="space-y-1">
                  <p className="font-medium">
                    {index + 1}. {question.question}
                  </p>
                  <Markdown className="[&>*]:overflow-wrap-anywhere line-clamp-3 text-muted-foreground text-xs leading-relaxed">
                    {question.context}
                  </Markdown>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted-foreground text-sm">{t.questionsEmpty}</p>
          )}

          {onViewAllQuestions ? (
            <Button size="sm" variant="outline" onClick={onViewAllQuestions}>
              {t.viewAllQuestions}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {primaryGuidelineSection ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpenCheckIcon className="size-4" aria-hidden />
              {primaryGuidelineSection.heading}
            </CardTitle>
            {guidelineMeta ? (
              <CardDescription>{guidelineMeta}</CardDescription>
            ) : null}
          </CardHeader>
          <CardContent>
            <Markdown className="[&>*]:overflow-wrap-anywhere line-clamp-6 text-sm leading-relaxed">
              {primaryGuidelineSection.content}
            </Markdown>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function StepRow({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2">
      <CheckCircle2Icon
        className="mt-0.5 size-4 text-emerald-600"
        aria-hidden
      />
      <p className="text-sm leading-relaxed">{text}</p>
    </div>
  );
}
