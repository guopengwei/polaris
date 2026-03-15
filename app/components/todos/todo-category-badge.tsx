import {
  Activity,
  Calendar,
  MoreHorizontal,
  Pill,
  TestTube,
  Utensils,
} from "lucide-react";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type Category =
  | "medication"
  | "appointment"
  | "exercise"
  | "diet"
  | "lab_work"
  | "other";

interface TodoCategoryBadgeProps {
  category: Category;
  className?: string;
  showIcon?: boolean;
}

const categoryConfig: Record<
  Category,
  { icon: React.ElementType; color: string }
> = {
  medication: {
    icon: Pill,
    color: "text-purple-600",
  },
  appointment: {
    icon: Calendar,
    color: "text-info",
  },
  exercise: {
    icon: Activity,
    color: "text-success",
  },
  diet: {
    icon: Utensils,
    color: "text-orange-600",
  },
  lab_work: {
    icon: TestTube,
    color: "text-pink-600",
  },
  other: {
    icon: MoreHorizontal,
    color: "text-muted-foreground",
  },
};

export function TodoCategoryBadge({
  category,
  className,
  showIcon = true,
}: TodoCategoryBadgeProps) {
  const { todos } = useTranslations();
  const config = categoryConfig[category] || categoryConfig.other;
  const Icon = config.icon;
  const labels = todos.filters;

  const label = (() => {
    switch (category) {
      case "medication":
        return labels.medication;
      case "appointment":
        return labels.appointment;
      case "exercise":
        return labels.exercise;
      case "diet":
        return labels.diet;
      case "lab_work":
        return labels.labWork;
      default:
        return labels.other;
    }
  })();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 text-xs",
        className,
      )}
    >
      {showIcon && <Icon className={cn("h-3 w-3", config.color)} />}
      {label}
    </span>
  );
}
