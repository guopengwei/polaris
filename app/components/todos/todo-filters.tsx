import { Check, ChevronDown } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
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

const filters = [
  { value: "all" as const, label: "All Tasks" },
  { value: "overdue" as const, label: "Overdue" },
  { value: "today" as const, label: "Due Today" },
  { value: "week" as const, label: "This Week" },
  { value: "completed" as const, label: "Completed" },
];

const priorities = [
  { value: undefined, label: "All Priorities" },
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

const categories = [
  { value: undefined, label: "All Categories" },
  { value: "medication", label: "Medication" },
  { value: "appointment", label: "Appointment" },
  { value: "exercise", label: "Exercise" },
  { value: "diet", label: "Diet" },
  { value: "lab_work", label: "Lab Work" },
  { value: "other", label: "Other" },
];

export function TodoFilters({
  currentFilter,
  onFilterChange,
  currentPriority,
  onPriorityChange,
  currentCategory,
  onCategoryChange,
}: TodoFiltersProps) {
  const selectedPriorityLabel =
    priorities.find((p) => p.value === currentPriority)?.label ||
    "All Priorities";
  const selectedCategoryLabel =
    categories.find((c) => c.value === currentCategory)?.label ||
    "All Categories";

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
