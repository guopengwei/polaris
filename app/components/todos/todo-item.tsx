import { ChevronDown, ChevronUp, Clock, TrashIcon } from "lucide-react";
import { useState } from "react";
import { useFetcher } from "react-router";
import { TodoCategoryBadge } from "~/components/todos/todo-category-badge";
import { TodoPriorityBadge } from "~/components/todos/todo-priority-badge";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  useRelativeTimeDistanceFormatter,
  useRelativeTimeFormatter,
} from "~/hooks/use-relative-time";
import type { SelectTodo } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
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
  const [isChecked, setIsChecked] = useState(Boolean(todo.completed));
  const [isExpanded, setIsExpanded] = useState(false);
  const isSubmitting = fetcher.state !== "idle";
  const id = todo.id;

  // Parse due date if it exists
  const dueDate = parseTodoDueDate(todo.dueDate);
  const now = new Date();
  const isOverdue = dueDate && dueDate.getTime() < now.getTime() && !isChecked;
  const isDueToday = dueDate && isSameLocalDay(dueDate, now);
  const dueDateIsoString = dueDate ? dueDate.toISOString() : "";

  const hasNotes = todo.notes && todo.notes.trim().length > 0;
  const notesId = `${id}-notes`;

  return (
    <li key={todo.id} className="p-4 hover:bg-accent">
      <div className="flex items-start gap-3">
        <Checkbox
          id={id}
          name={id}
          disabled={isSubmitting}
          checked={isChecked}
          onCheckedChange={() => {
            setIsChecked(!isChecked);
            fetcher.submit(
              {
                intent: "toggle",
                id,
              },
              { method: "POST", preventScrollReset: true },
            );
          }}
          className="mt-1"
        />

        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <label
              htmlFor={id}
              className={cn("font-medium text-sm", {
                "text-muted-foreground line-through": isChecked,
              })}
            >
              {todo.title}
            </label>

            <div className="flex items-center gap-2">
              {todo.patientName ? (
                <Badge variant="outline" className="text-xs">
                  {todo.patientName}
                </Badge>
              ) : null}
              {hasNotes && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-6 text-muted-foreground"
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
              <Button
                type="button"
                className="size-6 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                size="icon"
                variant="ghost"
                disabled={isSubmitting}
                aria-label={common.actions.delete}
                onClick={() => {
                  fetcher.submit(
                    {
                      intent: "delete",
                      id,
                    },
                    { method: "POST", preventScrollReset: true },
                  );
                }}
              >
                <TrashIcon className="size-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium text-xs",
                  isOverdue
                    ? "bg-red-100 text-red-700"
                    : isDueToday
                      ? "bg-orange-100 text-orange-700"
                      : "bg-slate-100 text-slate-700",
                )}
              >
                <Clock className="h-3 w-3" />
                {isOverdue
                  ? `${t.overdueBy} ${formatRelativeTimeDistance(dueDateIsoString)}`
                  : `${t.due} ${formatRelativeTime(dueDateIsoString)}`}
              </span>
            )}
          </div>

          {isExpanded && hasNotes && (
            <div
              id={notesId}
              className="rounded-md bg-muted/50 p-3 text-muted-foreground text-sm"
            >
              {todo.notes}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
