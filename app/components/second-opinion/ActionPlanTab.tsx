import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import {
  CheckCircle2Icon,
  ClipboardCopyIcon,
  MessageCircleQuestionIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { InfoCallout, PriorityBadge, SectionCard, UrgencyBadge } from "./utils";

export function ActionPlanTab({ report }: { report: SecondOpinionPayload }) {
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
      toast.success("Copied to clipboard", { description });
    });
  };

  const copyAllQuestions = () => {
    const allQuestions = sortedQuestions
      .map((q, idx) => {
        const priorityLabel = {
          critical: "CRITICAL",
          important: "IMPORTANT",
          helpful: "HELPFUL",
        }[q.priority];
        return `${idx + 1}. [${priorityLabel}] ${q.question}\n   Context: ${q.context}`;
      })
      .join("\n\n");

    const header =
      "Questions for My Oncologist (from Second Opinion Report)\n" +
      "=".repeat(65) +
      "\n\n";
    copyToClipboard(header + allQuestions, "All questions copied");
  };

  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {/* Questions for Oncologist */}
      {report.questionsForOncologist.length > 0 && (
        <SectionCard
          title="Questions for Your Oncologist"
          icon={<MessageCircleQuestionIcon className="size-5 text-blue-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              How to Use These Questions:
            </p>
            <p className="mt-1 break-words">
              These questions are tailored to your specific situation and
              prioritized by clinical importance. Critical questions could
              affect treatment decisions immediately, while important questions
              clarify strategy and helpful questions improve understanding. Copy
              individual questions or the full list to bring to your next
              appointment.
            </p>
          </InfoCallout>

          <div className="flex justify-end">
            <Button
              onClick={copyAllQuestions}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <ClipboardCopyIcon className="size-4" />
              Copy All Questions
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
                    Why this matters:{" "}
                  </span>
                  <span className="break-words">{q.context}</span>
                </div>

                <Button
                  onClick={() =>
                    copyToClipboard(
                      `${q.question}\n\nContext: ${q.context}`,
                      "Question copied",
                    )
                  }
                  variant="ghost"
                  size="sm"
                  className="gap-2"
                >
                  <ClipboardCopyIcon className="size-3" />
                  Copy Question
                </Button>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Patient Actions */}
      {report.patientActions.length > 0 && (
        <SectionCard
          title="Recommended Patient Actions"
          icon={<CheckCircle2Icon className="size-5 text-emerald-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">Taking Action:</p>
            <p className="mt-1 break-words">
              These are concrete steps you can take to optimize your care.
              Actions are prioritized by urgency (Immediate = within days, High
              = within 1-2 weeks, Moderate = next appointment, Routine =
              long-term). Check off actions as you complete them.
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
          title="Preparing for Your Next Appointment"
          icon={
            <MessageCircleQuestionIcon className="size-5 text-indigo-600" />
          }
        >
          <div className="space-y-3 text-sm">
            <p className="break-words font-medium">
              Tips for a Productive Discussion:
            </p>
            <ol className="list-decimal space-y-2 pl-5">
              <li className="break-words">
                <strong>Share this report:</strong> Bring a copy of this second
                opinion (or share digitally) with your oncologist before or
                during the appointment.
              </li>
              <li className="break-words">
                <strong>Start with critical questions:</strong> Address
                high-priority questions first in case time runs short.
              </li>
              <li className="break-words">
                <strong>Take notes:</strong> Write down (or record with
                permission) your doctor's responses to review later.
              </li>
              <li className="break-words">
                <strong>Ask for clarification:</strong> If answers are unclear,
                ask your doctor to explain in simpler terms or provide
                additional resources.
              </li>
              <li className="break-words">
                <strong>Request time to decide:</strong> If major treatment
                changes are discussed, it's okay to ask for time to think or get
                additional input.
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
          <p className="text-muted-foreground text-sm">
            <span className="break-words font-medium">Why: </span>
            <span className="break-words">{rationale}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
