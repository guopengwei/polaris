import type { LucideIcon } from "lucide-react";
import {
  ActivityIcon,
  ArrowLeftIcon,
  BookOpenCheckIcon,
  CalendarClockIcon,
  CompassIcon,
  FileTextIcon,
  FlaskConicalIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MessageSquareIcon,
  MicroscopeIcon,
  NotebookPenIcon,
  PlusIcon,
  SparklesIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { href, Link, NavLink, useMatch } from "react-router";

import { AppLogo } from "~/components/app-logo";
import { Button } from "~/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar";
import type { patientProfiles } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";

type SidebarProps = ComponentProps<typeof Sidebar>;
type PatientProfile = typeof patientProfiles.$inferSelect | undefined;

type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
};

type NavOptions = {
  basePath: string;
  hideMessages: boolean;
  hideCaregivers: boolean;
  hideExplore: boolean;
  showExploreToolLinks: boolean;
  tasksSegment: "todos" | "tasks";
};

function buildPatientPath(basePath: string, segment?: string) {
  const normalizedBase = basePath.endsWith("/")
    ? basePath.slice(0, -1)
    : basePath;
  if (!segment) {
    return normalizedBase;
  }
  return `${normalizedBase}/${segment}`;
}

function useNavItems(options: NavOptions): NavItem[] {
  const translations = useTranslations();
  const t = translations.dashboard.sidebar.items;
  const baseItems: NavItem[] = [
    {
      label: t.overview,
      to: options.basePath,
      icon: LayoutDashboardIcon,
      end: true,
    },
    {
      label: t.documents,
      to: buildPatientPath(options.basePath, "documents"),
      icon: FileTextIcon,
    },
    {
      label: t.selfReports,
      to: buildPatientPath(options.basePath, "self-reports"),
      icon: NotebookPenIcon,
    },
    {
      label: t.timeline,
      to: buildPatientPath(options.basePath, "timeline"),
      icon: CalendarClockIcon,
    },
    {
      label: t.biomarkers,
      to: buildPatientPath(options.basePath, "biomarkers"),
      icon: ActivityIcon,
    },
    {
      label: t.todos,
      to: buildPatientPath(options.basePath, options.tasksSegment),
      icon: ListTodoIcon,
    },
  ];

  if (!options.hideMessages) {
    baseItems.push({
      label: t.messages,
      to: buildPatientPath(options.basePath, "messages"),
      icon: MessageSquareIcon,
    });
  }

  if (!options.hideCaregivers) {
    baseItems.push({
      label: t.supportTeam,
      to: buildPatientPath(options.basePath, "caregivers"),
      icon: UsersIcon,
    });
  }

  if (!options.hideExplore) {
    baseItems.push({
      label: t.explore,
      to: buildPatientPath(options.basePath, "explore"),
      icon: CompassIcon,
    });
  }

  if (options.showExploreToolLinks) {
    baseItems.push(
      {
        label: t.guidelines,
        to: buildPatientPath(options.basePath, "guidelines"),
        icon: BookOpenCheckIcon,
      },
      {
        label: t.trials,
        to: buildPatientPath(options.basePath, "trials"),
        icon: FlaskConicalIcon,
      },
      {
        label: t.marketplace,
        to: buildPatientPath(options.basePath, "research-contribution"),
        icon: MicroscopeIcon,
      },
    );
  }

  baseItems.push({
    label: t.assistant,
    to: buildPatientPath(options.basePath, "assistant"),
    icon: SparklesIcon,
  });

  return baseItems;
}

function SidebarNavItem({ item }: { item: NavItem }) {
  const match = useMatch({
    path: item.to,
    end: item.end ?? false,
  });
  const isActive = Boolean(match);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
        <NavLink
          to={item.to}
          end={item.end}
          discover="none"
          className="flex w-full items-center gap-3"
          prefetch="intent"
        >
          <item.icon className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate font-medium">{item.label}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function PatientSidebar({
  profile: _profile,
  basePath = href("/dashboard"),
  hideMessages = false,
  hideCaregivers = false,
  hideExplore = false,
  showExploreToolLinks = false,
  tasksSegment = "todos",
  backTo,
  ...props
}: SidebarProps & {
  profile?: PatientProfile;
  basePath?: string;
  hideMessages?: boolean;
  hideCaregivers?: boolean;
  hideExplore?: boolean;
  showExploreToolLinks?: boolean;
  tasksSegment?: "todos" | "tasks";
  backTo?: { label: string; to: string; icon?: LucideIcon };
}) {
  const navItems = useNavItems({
    basePath,
    hideMessages,
    hideCaregivers,
    hideExplore,
    showExploreToolLinks,
    tasksSegment,
  });
  const { isMobile } = useSidebar();
  const { dashboard: t } = useTranslations();

  return (
    <Sidebar
      variant="inset"
      className="group-data-[side=left]:border-border/40"
      {...props}
    >
      <SidebarHeader className="border-sidebar-border/60 border-b pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link
                to={basePath}
                discover="none"
                prefetch="intent"
                className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
              >
                <AppLogo />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="space-y-6 overflow-y-auto px-2 pb-4">
        {isMobile && (
          <div className="grid grid-cols-3 gap-2 px-2 pb-4">
            <Button
              variant="outline"
              size="sm"
              className="h-auto min-h-11 flex-col gap-1 py-2 text-[11px]"
              asChild
            >
              <Link
                to={buildPatientPath(basePath, "documents")}
                discover="none"
                prefetch="intent"
              >
                <PlusIcon className="size-4" />
                <span>{t.uploadDocument}</span>
              </Link>
            </Button>
            {!hideCaregivers ? (
              <Button
                variant="outline"
                size="sm"
                className="h-auto min-h-11 flex-col gap-1 py-2 text-[11px]"
                asChild
              >
                <Link
                  to={buildPatientPath(basePath, "caregivers")}
                  discover="none"
                  prefetch="intent"
                >
                  <UserPlusIcon className="size-4" />
                  <span>{t.inviteSupportTeam}</span>
                </Link>
              </Button>
            ) : null}
            {!hideMessages ? (
              <Button
                variant="outline"
                size="sm"
                className="h-auto min-h-11 flex-col gap-1 py-2 text-[11px]"
                asChild
              >
                <Link
                  to={buildPatientPath(basePath, "messages")}
                  discover="none"
                  prefetch="intent"
                >
                  <MessageSquareIcon className="size-4" />
                  <span>{t.sidebar.items.messages}</span>
                </Link>
              </Button>
            ) : null}
          </div>
        )}
        <SidebarMenu className="space-y-1">
          {backTo && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={backTo.label}>
                <Link
                  to={backTo.to}
                  className="flex w-full items-center gap-3 text-muted-foreground hover:text-foreground"
                  prefetch="intent"
                >
                  {backTo.icon ? (
                    <backTo.icon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ArrowLeftIcon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate font-medium">{backTo.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          {navItems.map((item) => (
            <SidebarNavItem key={item.to} item={item} />
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
