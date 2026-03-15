import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type Priority = "low" | "normal" | "high" | "urgent";

interface TodoPriorityBadgeProps {
  priority: Priority;
  className?: string;
}

const priorityStyles: Record<
  Priority,
  { bg: string; text: string; border: string }
> = {
  low: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-300",
  },
  normal: {
    bg: "bg-cyan-100",
    text: "text-cyan-700",
    border: "border-cyan-300",
  },
  high: {
    bg: "bg-amber-100",
    text: "text-amber-700",
    border: "border-amber-300",
  },
  urgent: {
    bg: "bg-destructive/10",
    text: "text-destructive",
    border: "border-destructive/30",
  },
};

export function TodoPriorityBadge({
  priority,
  className,
}: TodoPriorityBadgeProps) {
  const { todos } = useTranslations();
  const styles = priorityStyles[priority] || priorityStyles.normal;
  const priorityLabel =
    priority === "urgent"
      ? todos.filters.urgent
      : priority === "high"
        ? todos.filters.high
        : priority === "normal"
          ? todos.filters.normal
          : todos.filters.low;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 font-medium text-xs",
        styles.bg,
        styles.text,
        styles.border,
        className,
      )}
    >
      {priorityLabel}
    </span>
  );
}
