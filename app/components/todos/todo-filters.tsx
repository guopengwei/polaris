import { Check, ChevronDown } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface TodoFiltersProps {
  currentFilter: "all" | "overdue" | "today" | "week" | "completed";
  onFilterChange: (
    filter: "all" | "overdue" | "today" | "week" | "completed",
  ) => void;
  currentPriority?: string;
  onPriorityChange: (priority: string | undefined) => void;
  currentCategory?: string;
  onCategoryChange: (category: string | undefined) => void;
}

export function TodoFilters({
  currentFilter,
  onFilterChange,
  currentPriority,
  onPriorityChange,
  currentCategory,
  onCategoryChange,
}: TodoFiltersProps) {
  const {
    todos: { filters: t },
  } = useTranslations();

  const filters = [
    { value: "all" as const, label: t.allTasks },
    { value: "overdue" as const, label: t.overdue },
    { value: "today" as const, label: t.dueToday },
    { value: "week" as const, label: t.thisWeek },
    { value: "completed" as const, label: t.completed },
  ];

  const priorities = [
    { value: undefined, label: t.allPriorities },
    { value: "urgent", label: t.urgent },
    { value: "high", label: t.high },
    { value: "normal", label: t.normal },
    { value: "low", label: t.low },
  ];

  const categories = [
    { value: undefined, label: t.allCategories },
    { value: "medication", label: t.medication },
    { value: "appointment", label: t.appointment },
    { value: "exercise", label: t.exercise },
    { value: "diet", label: t.diet },
    { value: "lab_work", label: t.labWork },
    { value: "other", label: t.other },
  ];

  const selectedPriorityLabel =
    priorities.find((p) => p.value === currentPriority)?.label ||
    t.allPriorities;
  const selectedCategoryLabel =
    categories.find((c) => c.value === currentCategory)?.label ||
    t.allCategories;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Main filter tabs */}
      <div className="flex gap-1 rounded-lg bg-muted p-1">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => onFilterChange(filter.value)}
            className={cn(
              "rounded-md px-3 py-1.5 font-medium text-sm transition-colors",
              currentFilter === filter.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Priority filter */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            {selectedPriorityLabel}
            <ChevronDown className="h-4 w-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {priorities.map((priority) => (
            <DropdownMenuItem
              key={priority.value || "all"}
              onClick={() => onPriorityChange(priority.value)}
              className="gap-2"
            >
              <Check
                className={cn(
                  "h-4 w-4",
                  currentPriority === priority.value
                    ? "opacity-100"
                    : "opacity-0",
                )}
              />
              {priority.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Category filter */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            {selectedCategoryLabel}
            <ChevronDown className="h-4 w-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {categories.map((category) => (
            <DropdownMenuItem
              key={category.value || "all"}
              onClick={() => onCategoryChange(category.value)}
              className="gap-2"
            >
              <Check
                className={cn(
                  "h-4 w-4",
                  currentCategory === category.value
                    ? "opacity-100"
                    : "opacity-0",
                )}
              />
              {category.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
