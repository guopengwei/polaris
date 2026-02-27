import { Link, useLocation } from "react-router";
import {
  FileTextIcon,
  HomeIcon,
  ListTodoIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  UsersIcon,
} from "lucide-react";
import { useMemo } from "react";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";
import { useSidebar } from "./sidebar";

type NavItem = {
  id: string;
  icon: typeof HomeIcon;
  href?: string;
  match?: string | string[];
  onClick?: () => void;
};

const isPathMatch = (pathname: string, match: string) =>
  pathname === match || pathname.startsWith(`${match}/`);

interface BottomNavigationProps {
  userRole?: "patient" | "caregiver" | "proxy";
  basePath?: string;
}

export function BottomNavigation({
  userRole = "patient",
  basePath,
}: BottomNavigationProps) {
  const location = useLocation();
  const { setOpenMobile } = useSidebar();
  const t = useTranslations().dashboard.bottomNav;

  const items = useMemo((): NavItem[] => {
    if (userRole === "caregiver") {
      return [
        {
          id: "patients",
          icon: UsersIcon,
          href: "/dashboard/patients",
          match: "/dashboard/patients",
        },
        {
          id: "messages",
          icon: MessageSquareIcon,
          href: "/dashboard/messages",
          match: "/dashboard/messages",
        },
        {
          id: "todos",
          icon: ListTodoIcon,
          href: "/dashboard/todos",
          match: "/dashboard/todos",
        },
        {
          id: "documents",
          icon: FileTextIcon,
          href: "/dashboard/documents",
          match: "/dashboard/documents",
        },
        {
          id: "more",
          icon: MoreHorizontalIcon,
          onClick: () => setOpenMobile(true),
        },
      ];
    }

    if (userRole === "proxy") {
      const normalizedBase = (basePath ?? "/dashboard").replace(/\/$/, "");
      return [
        {
          id: "home",
          icon: HomeIcon,
          href: normalizedBase,
          match: [normalizedBase, `${normalizedBase}/`],
        },
        {
          id: "documents",
          icon: FileTextIcon,
          href: `${normalizedBase}/documents`,
          match: `${normalizedBase}/documents`,
        },
        {
          id: "todos",
          icon: ListTodoIcon,
          href: `${normalizedBase}/tasks`,
          match: `${normalizedBase}/tasks`,
        },
        {
          id: "more",
          icon: MoreHorizontalIcon,
          onClick: () => setOpenMobile(true),
        },
      ];
    }

    return [
      {
        id: "home",
        icon: HomeIcon,
        href: "/dashboard",
        match: ["/dashboard", "/dashboard/"],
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
        id: "messages",
        icon: MessageSquareIcon,
        href: "/dashboard/messages",
        match: "/dashboard/messages",
      },
      {
        id: "more",
        icon: MoreHorizontalIcon,
        onClick: () => setOpenMobile(true),
      },
    ];
  }, [basePath, setOpenMobile, userRole]);

  const isActive = (item: NavItem): boolean => {
    if (!item.match) return false;
    const matches = Array.isArray(item.match) ? item.match : [item.match];
    return matches.some((match) => {
      if (Array.isArray(item.match)) {
        return location.pathname === match;
      }
      return isPathMatch(location.pathname, match);
    });
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-app-bottom-nav border-border/60 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 print:hidden md:hidden"
      aria-label={t.ariaLabel}
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
        {items.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          const label = t.items[item.id as keyof typeof t.items];

          const content = (
            <>
              <Icon
                className={cn(
                  "size-6 transition-transform",
                  active && "scale-110",
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "truncate text-[11px] font-medium leading-none",
                  active && "font-semibold",
                )}
              >
                {label}
              </span>
            </>
          );

          const className = cn(
            "flex min-h-11 min-w-0 flex-1 flex-col items-center gap-1 rounded-xl border border-transparent px-2 py-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            active
              ? "border-primary/30 bg-primary/10 text-primary shadow-sm"
              : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
          );

          if (item.href) {
            return (
              <Link
                key={item.id}
                to={item.href}
                prefetch="intent"
                className={className}
                aria-current={active ? "page" : undefined}
              >
                {content}
              </Link>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={className}
            >
              {content}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
