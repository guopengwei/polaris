import { Link, useLocation } from "react-router";
import {
  ActivityIcon,
  FileTextIcon,
  HomeIcon,
  CalendarIcon,
  SparklesIcon,
  ListTodoIcon,
} from "lucide-react";
import { cn } from "~/lib/utils";

type NavItem = {
  label: string;
  icon: typeof HomeIcon;
  href: string;
  match: string | string[];
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "Home",
    icon: HomeIcon,
    href: "/dashboard",
    match: ["/dashboard", "/dashboard/"],
  },
  {
    label: "Assistant",
    icon: SparklesIcon,
    href: "/dashboard/assistant",
    match: "/dashboard/assistant",
  },
  {
    label: "Documents",
    icon: FileTextIcon,
    href: "/dashboard/documents",
    match: "/dashboard/documents",
  },
  {
    label: "To Do",
    icon: ListTodoIcon,
    href: "/dashboard/todos",
    match: "/dashboard/todos",
  },
  {
    label: "Timeline",
    icon: CalendarIcon,
    href: "/dashboard/timeline",
    match: "/dashboard/timeline",
  },
  {
    label: "Health",
    icon: ActivityIcon,
    href: "/dashboard/biomarkers",
    match: "/dashboard/biomarkers",
  },
];

export function BottomNavigation() {
  const location = useLocation();

  const isActive = (item: NavItem): boolean => {
    const matches = Array.isArray(item.match) ? item.match : [item.match];
    return matches.some((match) => location.pathname === match);
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-border/60 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:hidden"
      aria-label="Mobile bottom navigation"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 py-2 safe-area-inset-bottom">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              to={item.href}
              prefetch="intent"
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-2 py-1.5 transition-colors",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon
                className={cn(
                  "size-5 transition-transform",
                  active && "scale-110",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "truncate text-[10px] font-medium leading-none",
                  active && "font-semibold",
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
