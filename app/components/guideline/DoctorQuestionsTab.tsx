import type { DoctorQuestion } from "@workers/guideline/types";
import {
  BookOpenCheckIcon,
  ClipboardCopyIcon,
  MessageCircleQuestionIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import { Separator } from "~/components/ui/separator";
import type { NccnGuidelineView } from "~/lib/guidelines/nccn-data.server";
import { useTranslations } from "~/lib/i18n/context";
import type { TranslationDictionary } from "~/lib/i18n/types";

import { InfoCallout, PriorityBadge, SectionCard } from "./utils";

export function DoctorQuestionsTab({
  questions,
  guidelineReference,
}: {
  questions: DoctorQuestion[];
  guidelineReference?: NccnGuidelineView | null;
}) {
  const t = useTranslations().dashboard.guidelines.components.doctorQuestions;
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const guidelineQuestions = guidelineReference?.sections.questionsToAsk;
  const guidelineReferenceSections =
    !guidelineQuestions && guidelineReference
      ? guidelineReference.referenceSections.slice(0, 3)
      : [];
  const { criticalQuestions, importantQuestions, helpfulQuestions } =
    useMemo(() => {
      const groupedQuestions = {
        criticalQuestions: [] as DoctorQuestion[],
        importantQuestions: [] as DoctorQuestion[],
        helpfulQuestions: [] as DoctorQuestion[],
      };

      questions.forEach((question) => {
        if (question.priority === "critical") {
          groupedQuestions.criticalQuestions.push(question);
          return;
        }

        if (question.priority === "important") {
          groupedQuestions.importantQuestions.push(question);
          return;
        }

        groupedQuestions.helpfulQuestions.push(question);
      });

      return {
        criticalQuestions: groupedQuestions.criticalQuestions.map(
          (question, index) => ({
            question,
            globalIndex: index,
          }),
        ),
        importantQuestions: groupedQuestions.importantQuestions.map(
          (question, index) => ({
            question,
            globalIndex: groupedQuestions.criticalQuestions.length + index,
          }),
        ),
        helpfulQuestions: groupedQuestions.helpfulQuestions.map(
          (question, index) => ({
            question,
            globalIndex:
              groupedQuestions.criticalQuestions.length +
              groupedQuestions.importantQuestions.length +
              index,
          }),
        ),
      };
    }, [questions]);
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

  const handleCopyQuestion = (question: string, index: number) => {
    navigator.clipboard.writeText(question);
    setCopiedIndex(index);
    toast.success(t.toasts.questionCopied);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleCopyAll = () => {
    const allQuestions = questions
      .map((q, idx) => `${idx + 1}. ${q.question}`)
      .join("\n\n");
    navigator.clipboard.writeText(allQuestions);
    toast.success(t.toasts.allCopied);
  };

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      <SectionCard
        title={t.title}
        icon={<MessageCircleQuestionIcon className="size-5 text-primary" />}
      >
        <InfoCallout>
          <p className="break-words font-semibold">{t.howToUse.title}</p>
          <p className="mt-1 break-words">{t.howToUse.description}</p>
        </InfoCallout>

        {questions.length > 0 && (
          <div className="flex justify-end">
            <Button onClick={handleCopyAll} variant="outline" size="sm">
              <ClipboardCopyIcon className="mr-2 size-4" />
              {t.copyAll}
            </Button>
          </div>
        )}
      </SectionCard>

      {/* Critical Questions */}
      {criticalQuestions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="break-words font-semibold text-lg">
              {t.critical.title}
            </h3>
            <PriorityBadge priority="critical" />
          </div>
          <p className="break-words text-muted-foreground text-sm">
            {t.critical.description}
          </p>

          <div className="space-y-4">
            {criticalQuestions.map(({ question, globalIndex }) => (
              <QuestionCard
                key={question.question}
                question={question}
                index={globalIndex}
                isCopied={copiedIndex === globalIndex}
                onCopy={() =>
                  handleCopyQuestion(question.question, globalIndex)
                }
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
              {t.important.title}
            </h3>
            <PriorityBadge priority="important" />
          </div>
          <p className="break-words text-muted-foreground text-sm">
            {t.important.description}
          </p>

          <div className="space-y-4">
            {importantQuestions.map(({ question, globalIndex }) => (
              <QuestionCard
                key={question.question}
                question={question}
                index={globalIndex}
                isCopied={copiedIndex === globalIndex}
                onCopy={() =>
                  handleCopyQuestion(question.question, globalIndex)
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
              {t.helpful.title}
            </h3>
            <PriorityBadge priority="helpful" />
          </div>
          <p className="break-words text-muted-foreground text-sm">
            {t.helpful.description}
          </p>

          <div className="space-y-4">
            {helpfulQuestions.map(({ question, globalIndex }) => (
              <QuestionCard
                key={question.question}
                question={question}
                index={globalIndex}
                isCopied={copiedIndex === globalIndex}
                onCopy={() =>
                  handleCopyQuestion(question.question, globalIndex)
                }
                t={t}
              />
            ))}
          </div>
        </div>
      )}

      {questions.length === 0 && !guidelineQuestions && (
        <p className="break-words text-muted-foreground text-sm">
          {t.noQuestions}
        </p>
      )}

      {guidelineQuestions ? (
        <>
          {(questions.length > 0 ||
            criticalQuestions.length > 0 ||
            importantQuestions.length > 0 ||
            helpfulQuestions.length > 0) && <Separator />}
          <SectionCard
            title={guidelineQuestions.heading}
            icon={<BookOpenCheckIcon className="size-5 text-primary" />}
          >
            {guidelineMeta ? (
              <p className="text-muted-foreground text-xs">{guidelineMeta}</p>
            ) : null}
            <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
              {guidelineQuestions.content}
            </Markdown>
          </SectionCard>
        </>
      ) : null}

      {guidelineReferenceSections.length > 0 ? (
        <>
          {questions.length > 0 && <Separator />}
          <SectionCard
            title={guidelineReference?.title ?? ""}
            icon={<BookOpenCheckIcon className="size-5 text-primary" />}
          >
            {guidelineMeta ? (
              <p className="text-muted-foreground text-xs">{guidelineMeta}</p>
            ) : null}
            <div className="space-y-4">
              {guidelineReferenceSections.map((section) => (
                <div key={section.heading} className="space-y-2">
                  <h4 className="font-semibold text-sm">{section.heading}</h4>
                  <Markdown className="[&>*]:overflow-wrap-anywhere line-clamp-6 space-y-2 text-muted-foreground">
                    {section.content}
                  </Markdown>
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      ) : null}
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
            <p className="break-words font-medium text-sm">{t.whyMatters}</p>
            <Markdown className="[&>*]:overflow-wrap-anywhere mt-1 space-y-2 text-muted-foreground">
              {question.context}
            </Markdown>
          </div>
        </div>
        <Button onClick={onCopy} variant="ghost" size="sm" className="shrink-0">
          <ClipboardCopyIcon className="size-4" />
          <span className="ml-2">{isCopied ? t.copied : t.copy}</span>
        </Button>
      </div>
    </div>
  );
}
