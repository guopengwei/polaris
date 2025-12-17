import type { DoctorQuestion } from "@workers/guideline/types";
import { ClipboardCopyIcon, MessageCircleQuestionIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Separator } from "~/components/ui/separator";
import { useTranslations } from "~/lib/i18n/context";
import type { TranslationDictionary } from "~/lib/i18n/types";

import { InfoCallout, PriorityBadge, SectionCard } from "./utils";

export function DoctorQuestionsTab({
  questions,
}: {
  questions: DoctorQuestion[];
}) {
  const t = useTranslations().dashboard.guidelines.components.doctorQuestions;
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopyQuestion = (question: string, index: number) => {
    navigator.clipboard.writeText(question);
    setCopiedIndex(index);
    toast.success(t?.toasts?.questionCopied ?? "Question copied to clipboard");
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleCopyAll = () => {
    const allQuestions = questions
      .map((q, idx) => `${idx + 1}. ${q.question}`)
      .join("\n\n");
    navigator.clipboard.writeText(allQuestions);
    toast.success(t?.toasts?.allCopied ?? "All questions copied to clipboard");
  };

  // Group questions by priority
  const criticalQuestions = questions.filter((q) => q.priority === "critical");
  const importantQuestions = questions.filter(
    (q) => q.priority === "important",
  );
  const helpfulQuestions = questions.filter((q) => q.priority === "helpful");

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      <SectionCard
        title={t?.title ?? "Doctor Discussion Guide"}
        icon={<MessageCircleQuestionIcon className="size-5 text-primary" />}
      >
        <InfoCallout>
          <p className="break-words font-semibold">
            {t?.howToUse?.title ?? "How to Use This Guide:"}
          </p>
          <p className="mt-1 break-words">
            {t?.howToUse?.description ??
              "These questions are tailored to your specific medical situation and designed to help you have a productive conversation with your oncologist. Feel free to copy them to your notes or print this page to bring to your appointment."}
          </p>
        </InfoCallout>

        {questions.length > 0 && (
          <div className="flex justify-end">
            <Button onClick={handleCopyAll} variant="outline" size="sm">
              <ClipboardCopyIcon className="mr-2 size-4" />
              {t?.copyAll ?? "Copy All Questions"}
            </Button>
          </div>
        )}
      </SectionCard>

      {/* Critical Questions */}
      {criticalQuestions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="break-words font-semibold text-lg">
              {t?.critical?.title ?? "Critical Questions"}
            </h3>
            <PriorityBadge priority="critical" />
          </div>
          <p className="break-words text-muted-foreground text-sm">
            {t?.critical?.description ??
              "These questions address urgent or crucial aspects of your care that should be discussed as soon as possible."}
          </p>

          <div className="space-y-4">
            {criticalQuestions.map((q, idx) => (
              <QuestionCard
                key={`${q.question.slice(0, 50)}-${idx}`}
                question={q}
                index={idx}
                isCopied={copiedIndex === idx}
                onCopy={() => handleCopyQuestion(q.question, idx)}
                t={t}
              />
            ))}
          </div>
        </div>
      )}

      {criticalQuestions.length > 0 && importantQuestions.length > 0 && (
        <Separator />
      )}

      {/* Important Questions */}
      {importantQuestions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="break-words font-semibold text-lg">
              {t?.important?.title ?? "Important Questions"}
            </h3>
            <PriorityBadge priority="important" />
          </div>
          <p className="break-words text-muted-foreground text-sm">
            {t?.important?.description ??
              "These questions will help clarify important treatment decisions and optimize your care plan."}
          </p>

          <div className="space-y-4">
            {importantQuestions.map((q, idx) => (
              <QuestionCard
                key={`${q.question.slice(0, 50)}-${idx}`}
                question={q}
                index={criticalQuestions.length + idx}
                isCopied={copiedIndex === criticalQuestions.length + idx}
                onCopy={() =>
                  handleCopyQuestion(q.question, criticalQuestions.length + idx)
                }
                t={t}
              />
            ))}
          </div>
        </div>
      )}

      {(criticalQuestions.length > 0 || importantQuestions.length > 0) &&
        helpfulQuestions.length > 0 && <Separator />}

      {/* Helpful Questions */}
      {helpfulQuestions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="break-words font-semibold text-lg">
              {t?.helpful?.title ?? "Helpful Questions"}
            </h3>
            <PriorityBadge priority="helpful" />
          </div>
          <p className="break-words text-muted-foreground text-sm">
            {t?.helpful?.description ??
              "These questions can provide additional insights and help you better understand your condition and treatment."}
          </p>

          <div className="space-y-4">
            {helpfulQuestions.map((q, idx) => (
              <QuestionCard
                key={`${q.question.slice(0, 50)}-${idx}`}
                question={q}
                index={
                  criticalQuestions.length + importantQuestions.length + idx
                }
                isCopied={
                  copiedIndex ===
                  criticalQuestions.length + importantQuestions.length + idx
                }
                onCopy={() =>
                  handleCopyQuestion(
                    q.question,
                    criticalQuestions.length + importantQuestions.length + idx,
                  )
                }
                t={t}
              />
            ))}
          </div>
        </div>
      )}

      {questions.length === 0 && (
        <p className="break-words text-muted-foreground text-sm">
          {t?.noQuestions ??
            "No specific questions identified. Please discuss your treatment plan and any concerns with your oncologist."}
        </p>
      )}
    </div>
  );
}

function QuestionCard({
  question,
  index,
  isCopied,
  onCopy,
  t,
}: {
  question: DoctorQuestion;
  index: number;
  isCopied: boolean;
  onCopy: () => void;
  t: TranslationDictionary["dashboard"]["guidelines"]["components"]["doctorQuestions"];
}) {
  return (
    <div className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <p className="break-words font-semibold">
            {index + 1}. {question.question}
          </p>
          <div className="rounded-md bg-muted/50 p-3">
            <p className="break-words font-medium text-sm">
              {t?.whyMatters ?? "Why this matters:"}
            </p>
            <p className="mt-1 break-words text-muted-foreground text-sm">
              {question.context}
            </p>
          </div>
        </div>
        <Button onClick={onCopy} variant="ghost" size="sm" className="shrink-0">
          <ClipboardCopyIcon className="size-4" />
          <span className="ml-2">
            {isCopied ? (t?.copied ?? "Copied!") : (t?.copy ?? "Copy")}
          </span>
        </Button>
      </div>
    </div>
  );
}
