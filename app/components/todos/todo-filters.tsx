import { Check, ChevronDown, FilterIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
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
    todos,
    common: { actions: commonActions },
  } = useTranslations();
  const t = todos.filters;
  const [isSheetOpen, setIsSheetOpen] = useState(false);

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

  const activeFilterCount =
    (currentPriority ? 1 : 0) + (currentCategory ? 1 : 0);

  return (
    <div className="flex flex-col gap-4">
      {/* Mobile: Scrollable Chips + Filter Button */}
      <div className="flex items-center gap-2 md:hidden">
        <div className="scrollbar-hide flex-1 overflow-x-auto">
          <div className="flex gap-1.5 pb-1">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => onFilterChange(filter.value)}
                className={cn(
                  "whitespace-nowrap rounded-full border px-4 py-1.5 font-medium text-xs transition-all",
                  currentFilter === filter.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/60 bg-background text-muted-foreground",
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="relative h-8 gap-2 rounded-full border-border/60"
            >
              <FilterIcon className="size-3.5" />
              {commonActions.filter}
              {activeFilterCount > 0 && (
                <span className="-top-1 -right-1 absolute flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl p-6">
            <SheetHeader className="text-left">
              <SheetTitle>{commonActions.filter}</SheetTitle>
              <SheetDescription>{todos.noTasksFoundDetail}</SheetDescription>
            </SheetHeader>
            <div className="mt-6 space-y-6">
              <div className="space-y-3">
                <p className="font-semibold text-sm">{t.allPriorities}</p>
                <div className="flex flex-wrap gap-2">
                  {priorities.map((p) => (
                    <button
                      key={p.value || "all"}
                      type="button"
                      onClick={() => onPriorityChange(p.value)}
                      className={cn(
                        "rounded-full border px-4 py-2 text-sm transition-all",
                        currentPriority === p.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border/60 text-muted-foreground",
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <p className="font-semibold text-sm">{t.allCategories}</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <button
                      key={c.value || "all"}
                      type="button"
                      onClick={() => onCategoryChange(c.value)}
                      className={cn(
                        "rounded-full border px-4 py-2 text-sm transition-all",
                        currentCategory === c.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border/60 text-muted-foreground",
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              <Button className="w-full" onClick={() => setIsSheetOpen(false)}>
                {commonActions.close}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: Standard Filters */}
      <div className="hidden flex-wrap items-center gap-2 md:flex">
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
    </div>
  );
}
