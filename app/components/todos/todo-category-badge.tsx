import {
  Activity,
  Calendar,
  MoreHorizontal,
  Pill,
  TestTube,
  Utensils,
} from "lucide-react";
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
  { label: string; icon: React.ElementType; color: string }
> = {
  medication: {
    label: "Medication",
    icon: Pill,
    color: "text-purple-600",
  },
  appointment: {
    label: "Appointment",
    icon: Calendar,
    color: "text-blue-600",
  },
  exercise: {
    label: "Exercise",
    icon: Activity,
    color: "text-green-600",
  },
  diet: {
    label: "Diet",
    icon: Utensils,
    color: "text-orange-600",
  },
  lab_work: {
    label: "Lab Work",
    icon: TestTube,
    color: "text-pink-600",
  },
  other: {
    label: "Other",
    icon: MoreHorizontal,
    color: "text-gray-600",
  },
};

export function TodoCategoryBadge({
  category,
  className,
  showIcon = true,
}: TodoCategoryBadgeProps) {
  const config = categoryConfig[category] || categoryConfig.other;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 text-xs",
        className,
      )}
    >
      {showIcon && <Icon className={cn("h-3 w-3", config.color)} />}
      {config.label}
    </span>
  );
}
