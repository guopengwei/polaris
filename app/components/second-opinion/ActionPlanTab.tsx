import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import {
  CheckCircle2Icon,
  ClipboardCopyIcon,
  MessageCircleQuestionIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import { useTranslations } from "~/lib/i18n/context";
import { InfoCallout, PriorityBadge, SectionCard, UrgencyBadge } from "./utils";

export function ActionPlanTab({ report }: { report: SecondOpinionPayload }) {
  const t = useTranslations().dashboard.secondOpinionPage.report.actionPlan;
  // Sort questions by priority
  const sortedQuestions = [...report.questionsForOncologist].sort((a, b) => {
    const priorityOrder = { critical: 0, important: 1, helpful: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  // Sort patient actions by urgency
  const sortedActions = [...report.patientActions].sort((a, b) => {
    const urgencyOrder = { immediate: 0, high: 1, moderate: 2, routine: 3 };
    return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
  });

  const copyToClipboard = (text: string, description: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success(t.toasts.copiedTitle, { description });
    });
  };

  const copyAllQuestions = () => {
    const allQuestions = sortedQuestions
      .map((q, idx) => {
        const priorityLabel = {
          critical: t.clipboard.priorityLabels.critical,
          important: t.clipboard.priorityLabels.important,
          helpful: t.clipboard.priorityLabels.helpful,
        }[q.priority];
        return `${idx + 1}. [${priorityLabel}] ${q.question}\n   ${t.clipboard.contextLabel} ${q.context}`;
      })
      .join("\n\n");

    const header = `${t.clipboard.headerTitle}\n${"=".repeat(65)}\n\n`;
    copyToClipboard(header + allQuestions, t.toasts.allCopiedDescription);
  };

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Questions for Oncologist */}
      {report.questionsForOncologist.length > 0 && (
        <SectionCard
          title={t.questions.title}
          icon={<MessageCircleQuestionIcon className="size-5 text-blue-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t.questions.calloutTitle}
            </p>
            <p className="mt-1 break-words">{t.questions.calloutDescription}</p>
          </InfoCallout>

          <div className="flex justify-end">
            <Button
              onClick={copyAllQuestions}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <ClipboardCopyIcon className="size-4" />
              {t.questions.copyAll}
            </Button>
          </div>

          <div className="space-y-4">
            {sortedQuestions.map((q, _idx) => (
              <div
                key={`${q.question.slice(0, 50)}-${q.priority}`}
                className="space-y-3 rounded-lg border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <h4 className="flex-1 break-words font-medium">
                    {q.question}
                  </h4>
                  <PriorityBadge priority={q.priority} />
                </div>

                <div className="text-muted-foreground text-sm">
                  <span className="break-words font-medium">
                    {t.questions.whyThisMatters}{" "}
                  </span>
                  <Markdown className="[&>*]:overflow-wrap-anywhere inline">
                    {q.context}
                  </Markdown>
                </div>

                <Button
                  onClick={() =>
                    copyToClipboard(
                      `${q.question}\n\n${t.clipboard.contextLabel} ${q.context}`,
                      t.toasts.questionCopiedDescription,
                    )
                  }
                  variant="ghost"
                  size="sm"
                  className="gap-2"
                >
                  <ClipboardCopyIcon className="size-3" />
                  {t.questions.copyQuestion}
                </Button>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Patient Actions */}
      {report.patientActions.length > 0 && (
        <SectionCard
          title={t.patientActions.title}
          icon={<CheckCircle2Icon className="size-5 text-emerald-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              {t.patientActions.calloutTitle}
            </p>
            <p className="mt-1 break-words">
              {t.patientActions.calloutDescription}
            </p>
          </InfoCallout>

          <div className="space-y-4">
            {sortedActions.map((action) => (
              <ActionChecklistItem
                key={`${action.action.slice(0, 50)}-${action.urgency}`}
                action={action.action}
                urgency={action.urgency}
                rationale={action.rationale}
              />
            ))}
          </div>
        </SectionCard>
      )}

      {/* Preparation for Doctor Visit */}
      {report.questionsForOncologist.length > 0 && (
        <SectionCard
          title={t.prep.title}
          icon={
            <MessageCircleQuestionIcon className="size-5 text-indigo-600" />
          }
        >
          <div className="space-y-3 text-sm">
            <p className="break-words font-medium">{t.prep.tipsTitle}</p>
            <ol className="list-decimal space-y-2 pl-5">
              <li className="break-words">
                <strong>{t.prep.items.shareTitle}</strong>{" "}
                {t.prep.items.shareDescription}
              </li>
              <li className="break-words">
                <strong>{t.prep.items.startTitle}</strong>{" "}
                {t.prep.items.startDescription}
              </li>
              <li className="break-words">
                <strong>{t.prep.items.notesTitle}</strong>{" "}
                {t.prep.items.notesDescription}
              </li>
              <li className="break-words">
                <strong>{t.prep.items.clarifyTitle}</strong>{" "}
                {t.prep.items.clarifyDescription}
              </li>
              <li className="break-words">
                <strong>{t.prep.items.timeTitle}</strong>{" "}
                {t.prep.items.timeDescription}
              </li>
            </ol>
          </div>
        </SectionCard>
      )}
    </div>
  );
}

function ActionChecklistItem({
  action,
  urgency,
  rationale,
}: {
  action: string;
  urgency: "immediate" | "high" | "moderate" | "routine";
  rationale: string;
}) {
  const t = useTranslations().dashboard.secondOpinionPage.report.actionPlan;
  const [checked, setChecked] = useState(false);

  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-1 size-4 cursor-pointer rounded border-gray-300"
        />
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-4">
            <p
              className={`break-words font-medium ${checked ? "text-muted-foreground line-through" : ""}`}
            >
              {action}
            </p>
            <UrgencyBadge urgency={urgency} />
          </div>
          <div className="text-muted-foreground text-sm">
            <span className="break-words font-medium">{t.whyLabel}</span>
            <Markdown className="[&>*]:overflow-wrap-anywhere inline">
              {rationale}
            </Markdown>
          </div>
        </div>
      </div>
    </div>
  );
}
