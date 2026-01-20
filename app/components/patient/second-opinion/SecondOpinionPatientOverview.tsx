import type {
  DoctorQuestion,
  PatientAction,
  SecondOpinionPayload,
} from "@workers/second-opinion/types";
import { CheckCircle2Icon, HelpCircleIcon, ListTodoIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { useTranslations } from "~/lib/i18n/context";

type SecondOpinionPatientOverviewProps = {
  report: SecondOpinionPayload;
  onViewActionPlan?: () => void;
  onViewAllQuestions?: () => void;
};

const URGENCY_ORDER: Record<PatientAction["urgency"], number> = {
  immediate: 0,
  high: 1,
  moderate: 2,
  routine: 3,
};

const PRIORITY_ORDER: Record<DoctorQuestion["priority"], number> = {
  critical: 0,
  important: 1,
  helpful: 2,
};

export function SecondOpinionPatientOverview({
  report,
  onViewActionPlan,
  onViewAllQuestions,
}: SecondOpinionPatientOverviewProps) {
  const t = useTranslations().dashboard.secondOpinionPage.patientOverview;

  const takeaways = report.keyTakeaways
    .map((takeaway) => takeaway.trim())
    .filter(Boolean)
    .slice(0, 5);

  const topActions = [...report.patientActions]
    .filter((action) => Boolean(action.action?.trim()))
    .sort(
      (left, right) =>
        URGENCY_ORDER[left.urgency] - URGENCY_ORDER[right.urgency],
    )
    .slice(0, 3);

  const topQuestions = [...report.questionsForOncologist]
    .filter((question) => Boolean(question.question?.trim()))
    .sort(
      (left, right) =>
        PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority],
    )
    .slice(0, 5);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.summaryTitle}</CardTitle>
          <CardDescription>{t.summaryDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {takeaways.length > 0 ? (
            <div className="space-y-2">
              <p className="font-medium text-sm">{t.keyTakeawaysTitle}</p>
              <ul className="space-y-2 text-sm">
                {takeaways.map((takeaway) => (
                  <li key={takeaway} className="flex items-start gap-2">
                    <span className="mt-1 font-bold text-primary">•</span>
                    <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
                      {takeaway}
                    </Markdown>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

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
          {topActions.length > 0 ? (
            <div className="space-y-2">
              {topActions.map((action) => (
                <StepRow
                  key={`${action.action}-${action.urgency}`}
                  text={action.action}
                />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">{t.actionsEmpty}</p>
          )}

          {onViewActionPlan ? (
            <Button variant="outline" size="sm" onClick={onViewActionPlan}>
              {t.viewActionPlan}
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
                <li key={`${question.question}-${index}`} className="space-y-1">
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
