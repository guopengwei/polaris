import { Link, useLocation } from "react-router";
import {
  CompassIcon,
  FileTextIcon,
  HomeIcon,
  CalendarIcon,
  SparklesIcon,
  ListTodoIcon,
} from "lucide-react";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type NavItem = {
  id: "home" | "assistant" | "documents" | "todos" | "timeline" | "explore";
  icon: typeof HomeIcon;
  href: string;
  match: string | string[];
};

const NAV_ITEMS: NavItem[] = [
  {
    id: "home",
    icon: HomeIcon,
    href: "/dashboard",
    match: ["/dashboard", "/dashboard/"],
  },
  {
    id: "assistant",
    icon: SparklesIcon,
    href: "/dashboard/assistant",
    match: "/dashboard/assistant",
  },
  {
    id: "documents",
    icon: FileTextIcon,
    href: "/dashboard/documents",
    match: "/dashboard/documents",
  },
  {
    id: "todos",
    icon: ListTodoIcon,
    href: "/dashboard/todos",
    match: "/dashboard/todos",
  },
  {
    id: "timeline",
    icon: CalendarIcon,
    href: "/dashboard/timeline",
    match: "/dashboard/timeline",
  },
  {
    id: "explore",
    icon: CompassIcon,
    href: "/dashboard/explore",
    match: "/dashboard/explore",
  },
];

export function BottomNavigation() {
  const location = useLocation();
  const t = useTranslations().dashboard.bottomNav;

  const isPathMatch = (pathname: string, match: string) =>
    pathname === match || pathname.startsWith(`${match}/`);

  const isActive = (item: NavItem): boolean => {
    const matches = Array.isArray(item.match) ? item.match : [item.match];
    if (Array.isArray(item.match)) {
      return matches.some((match) => location.pathname === match);
    }
    return matches.some((match) => isPathMatch(location.pathname, match));
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-app-bottom-nav border-border/60 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 print:hidden md:hidden"
      aria-label={t.ariaLabel}
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          const label = t.items[item.id];

          return (
            <Link
              key={item.href}
              to={item.href}
              prefetch="intent"
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-2 py-1.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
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
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
