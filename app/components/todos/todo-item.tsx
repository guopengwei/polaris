import { ChevronDown, ChevronUp, Clock, TrashIcon } from "lucide-react";
import { useState } from "react";
import { useFetcher } from "react-router";
import { TodoCategoryBadge } from "~/components/todos/todo-category-badge";
import { TodoPriorityBadge } from "~/components/todos/todo-priority-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  useRelativeTimeDistanceFormatter,
  useRelativeTimeFormatter,
} from "~/hooks/use-relative-time";
import type { SelectTodo } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { useWorkflowControlsCopy } from "~/lib/i18n/workflow-controls-copy";
import { hasTaskCompletionConflict } from "~/lib/task-state";
import { cn, parseTodoDueDate } from "~/lib/utils";

type TodoWithPatient = SelectTodo & { patientName?: string };

function isSameLocalDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function TodoItem({ todo }: { todo: TodoWithPatient }) {
  const {
    common,
    todos: { item: t },
  } = useTranslations();
  const formatRelativeTime = useRelativeTimeFormatter();
  const formatRelativeTimeDistance = useRelativeTimeDistanceFormatter();
  const fetcher = useFetcher();
  const copy = useWorkflowControlsCopy();
  const conflicting = hasTaskCompletionConflict(todo.completed, todo.column);
  const isChecked =
    fetcher.state !== "idle" && fetcher.formData?.get("completed") != null
      ? fetcher.formData.get("completed") === "true"
      : Boolean(todo.completed);
  const [isExpanded, setIsExpanded] = useState(false);
  const isSubmitting = fetcher.state !== "idle";
  const id = todo.id;

  // Parse due date if it exists
  const dueDate = parseTodoDueDate(todo.dueDate);
  const now = new Date();
  const isOverdue =
    dueDate && dueDate.getTime() < now.getTime() && !isChecked && !conflicting;
  const isDueToday = dueDate && isSameLocalDay(dueDate, now);
  const dueDateIsoString = dueDate ? dueDate.toISOString() : "";

  const hasNotes = todo.notes && todo.notes.trim().length > 0;
  const notesId = `${id}-notes`;

  return (
    <li
      key={todo.id}
      className={cn(
        "p-4 transition",
        "mb-3 rounded-xl border border-border/60 bg-card shadow-sm hover:bg-accent md:mb-0 md:rounded-none md:border-0 md:border-b md:bg-transparent md:shadow-none",
        isChecked && "opacity-80",
      )}
    >
      <div className="flex items-start gap-4">
        <div className="flex h-6 items-center">
          <Checkbox
            id={id}
            name={id}
            disabled={isSubmitting}
            checked={conflicting && !isSubmitting ? "indeterminate" : isChecked}
            aria-describedby={
              conflicting ? `${id}-completion-conflict` : undefined
            }
            onCheckedChange={() => {
              fetcher.submit(
                {
                  intent: "toggle",
                  completed: String(!isChecked),
                  id,
                },
                { method: "POST", preventScrollReset: true },
              );
            }}
            className="size-5"
          />
        </div>

        <div className="flex-1 space-y-3">
          {fetcher.state === "idle" && fetcher.data?.status === "error" ? (
            <p role="alert" className="text-destructive text-sm">
              {common.messages.pleaseTryAgain}
            </p>
          ) : null}
          <div className="flex items-start justify-between gap-3">
            <label
              htmlFor={id}
              className={cn(
                "font-semibold text-sm leading-tight md:font-medium",
                {
                  "text-muted-foreground line-through": isChecked,
                },
              )}
            >
              {todo.title}
            </label>

            <div className="flex shrink-0 items-center gap-1.5">
              {hasNotes && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-muted-foreground md:size-6"
                  onClick={() => setIsExpanded(!isExpanded)}
                  aria-expanded={isExpanded}
                  aria-controls={notesId}
                  aria-label={
                    isExpanded ? common.actions.close : common.actions.more
                  }
                >
                  {isExpanded ? (
                    <ChevronUp className="size-4" />
                  ) : (
                    <ChevronDown className="size-4" />
                  )}
                </Button>
              )}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive md:size-6"
                    size="icon"
                    variant="ghost"
                    disabled={isSubmitting}
                    aria-label={common.actions.delete}
                  >
                    <TrashIcon className="size-4 md:size-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{common.actions.delete}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {common.actions.deleteConfirmation}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>
                      {common.actions.cancel}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() =>
                        fetcher.submit(
                          { intent: "delete", id },
                          { method: "POST", preventScrollReset: true },
                        )
                      }
                    >
                      {common.actions.delete}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {conflicting && (
            <p
              id={`${id}-completion-conflict`}
              className="text-muted-foreground text-sm"
            >
              {copy.taskConflict}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {todo.patientName ? (
              <Badge
                variant="outline"
                className="border-primary/20 bg-primary/5 font-bold text-[10px] text-link uppercase tracking-wider"
              >
                {todo.patientName}
              </Badge>
            ) : null}
            <TodoPriorityBadge
              priority={todo.priority as "low" | "normal" | "high" | "urgent"}
            />
            <TodoCategoryBadge
              category={
                todo.category as
                  | "medication"
                  | "appointment"
                  | "exercise"
                  | "diet"
                  | "lab_work"
                  | "other"
              }
            />

            {dueDate && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium text-xs",
                  isOverdue
                    ? "bg-destructive/10 text-destructive"
                    : isDueToday
                      ? "bg-amber-100 text-amber-700"
                      : "bg-muted text-muted-foreground",
                )}
              >
                <Clock className="h-3.5 w-3.5" />
                {isOverdue
                  ? `${t.overdueBy} ${formatRelativeTimeDistance(dueDateIsoString)}`
                  : `${t.due} ${formatRelativeTime(dueDateIsoString)}`}
              </span>
            )}
          </div>

          {isExpanded && hasNotes && (
            <div
              id={notesId}
              className="rounded-lg bg-muted/50 p-3 text-muted-foreground text-sm leading-relaxed"
            >
              {todo.notes}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
