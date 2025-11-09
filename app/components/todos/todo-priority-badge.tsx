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
    bg: "bg-red-100",
    text: "text-red-700",
    border: "border-red-300",
  },
};

const priorityLabels: Record<Priority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
};

export function TodoPriorityBadge({
  priority,
  className,
}: TodoPriorityBadgeProps) {
  const styles = priorityStyles[priority] || priorityStyles.normal;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 font-medium text-xs uppercase",
        styles.bg,
        styles.text,
        styles.border,
        className,
      )}
    >
      {priorityLabels[priority]}
    </span>
  );
}
