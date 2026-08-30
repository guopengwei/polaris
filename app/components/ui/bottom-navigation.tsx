import { Link, useLocation } from "react-router";
import {
 FileTextIcon,
 HomeIcon,
 ListTodoIcon,
 MessageSquareIcon,
 MoreHorizontalIcon,
 SparklesIcon,
 UsersIcon,
} from "lucide-react";
import { useMemo } from "react";
import { useTranslations } from "~/lib/i18n/context";
import { patientRoutes, supportRoutes } from "~/lib/routes";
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
 mode: "patient" | "caregiver" | "managed-patient" | "support-patient";
 basePath?: string;
}

export function BottomNavigation({
 mode,
 basePath,
}: BottomNavigationProps) {
 const location = useLocation();
 const { setOpenMobile } = useSidebar();
 const translations = useTranslations();
 const t = translations.dashboard.bottomNav;

 const items = useMemo((): NavItem[] => {
 if (mode === "caregiver") {
 return [
      {
        id: "home",
        icon: HomeIcon,
        href: supportRoutes.queue(),
        match: supportRoutes.queue(),
 },
 {
 id: "patients",
 icon: UsersIcon,
 href: supportRoutes.patients(),
 match: supportRoutes.patients(),
 },
 {
 id: "messages",
 icon: MessageSquareIcon,
 href: supportRoutes.messages(),
 match: supportRoutes.messages(),
 },
 {
 id: "todos",
 icon: ListTodoIcon,
 href: supportRoutes.tasks(),
 match: supportRoutes.tasks(),
 },
 {
 id: "more",
 icon: MoreHorizontalIcon,
 onClick: () => setOpenMobile(true),
 },
 ];
 }

 if (mode === "managed-patient") {
 const normalizedBase = requireWorkspaceBasePath(mode, basePath);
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
 id: "assistant",
 icon: SparklesIcon,
 href: `${normalizedBase}/assistant`,
 match: `${normalizedBase}/assistant`,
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

 if (mode === "support-patient") {
 const normalizedBase = requireWorkspaceBasePath(mode, basePath);
 return [
 {
 id: "summary",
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
 id: "messages",
 icon: MessageSquareIcon,
 href: `${normalizedBase}/messages`,
 match: `${normalizedBase}/messages`,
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
 href: patientRoutes.home(),
 match: [patientRoutes.home(), `${patientRoutes.home()}/`],
 },
 {
 id: "documents",
 icon: FileTextIcon,
 href: patientRoutes.documents(),
 match: patientRoutes.documents(),
 },
 {
 id: "assistant",
 icon: SparklesIcon,
 href: patientRoutes.assistant(),
 match: patientRoutes.assistant(),
 },
 {
 id: "todos",
 icon: ListTodoIcon,
 href: patientRoutes.tasks(),
 match: patientRoutes.tasks(),
 },
 {
 id: "more",
 icon: MoreHorizontalIcon,
 onClick: () => setOpenMobile(true),
 },
 ];
 }, [basePath, mode, setOpenMobile]);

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
 className="fixed inset-x-0 bottom-0 z-app-bottom-nav border-border border-t bg-background print:hidden md:hidden"
 aria-label={t.ariaLabel}
 >
 <div className="mx-auto flex max-w-lg items-stretch px-1 pt-1 pb-[max(env(safe-area-inset-bottom),0.25rem)]">
 {items.map((item) => {
 const active = isActive(item);
 const Icon = item.icon;
      const label =
        mode === "support-patient" && item.id === "summary"
          ? translations.supportWorkspace.layout.tabs.summary
          : mode === "caregiver" && item.id === "home"
            ? translations.dashboard.caregiver.quickActions.openQueue
            : t.items[item.id as keyof typeof t.items];

 const content = (
 <>
 <Icon
 className={cn(
 "size-5",
 )}
 aria-hidden="true"
 />
 <span
 className={cn(
 "line-clamp-2 max-w-full break-words text-center text-[11px] font-medium leading-tight",
 active && "font-semibold",
 )}
 >
 {label}
 </span>
 </>
 );

 const className = cn(
 "relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5 outline-none transition-colors after:absolute after:inset-x-auto after:top-0 after:h-0.5 after:w-6 after:rounded-full after:bg-transparent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60",
 active
 ? "text-link after:bg-primary"
 : "text-muted-foreground hover:bg-muted/40 hover:text-foreground",
 );

 if (item.href) {
 return (
           <Link
             key={item.id}
             to={item.href}
             discover="none"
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

function requireWorkspaceBasePath(
 mode: "managed-patient" | "support-patient",
 basePath: string | undefined,
) {
 if (!basePath) {
 throw new Error(`BottomNavigation mode "${mode}" requires a basePath`);
 }
 return basePath.replace(/\/$/, "");
}
