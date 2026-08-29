import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboardIcon,
  ListTodoIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  NotebookTabsIcon,
  UserCircleIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { Link, NavLink, useMatch } from "react-router";

import { AppLogo } from "~/components/app-logo";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "~/components/ui/sidebar";
import { useTranslations } from "~/lib/i18n/context";
import { supportPatientRoutes, supportRoutes } from "~/lib/routes";

type SidebarProps = ComponentProps<typeof Sidebar>;

type RecentPatient = {
  id: string;
  name: string;
  email: string;
  diagnosis: string | null;
  unreadMessages: number | null;
};

type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  unreadCount?: number;
};

function useNavItems(unreadCounts?: {
  messages: number;
  todos: number;
}): NavItem[] {
  const translations = useTranslations();
  const t = translations.dashboard.sidebarCaregiver.items;
  return [
    {
      label: translations.dashboard.caregiver.quickActions.openQueue,
      to: supportRoutes.queue(),
      icon: LayoutDashboardIcon,
      end: true,
    },
    {
      label: t.myPatients,
      to: supportRoutes.patients(),
      icon: UsersIcon,
    },
    {
      label: t.messages,
      to: supportRoutes.messages(),
      icon: MessageSquareIcon,
      unreadCount: unreadCounts?.messages,
    },
    {
      label: t.todos,
      to: supportRoutes.tasks(),
      icon: ListTodoIcon,
      unreadCount: unreadCounts?.todos,
    },
    {
      label: translations.supportWorkspace.layout.categories.clinical,
      to: supportRoutes.reports(),
      icon: NotebookTabsIcon,
    },
    {
      label: translations.dashboard.bottomNav.items.more,
      to: supportRoutes.hub(),
      icon: MoreHorizontalIcon,
      end: true,
    },
  ];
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
          <span className="flex-1 truncate font-medium">{item.label}</span>
          {item.unreadCount && item.unreadCount > 0 && (
            <Badge
              variant="default"
              className="ms-auto flex size-5 items-center justify-center p-0 text-[10px]"
            >
              {item.unreadCount > 99 ? "99+" : item.unreadCount}
            </Badge>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function SupportTeamSidebar({
  patientCount: _patientCount = 0,
  proxyCount = 0,
  recentPatients = [],
  unreadCounts,
  ...props
}: SidebarProps & {
  patientCount?: number;
  proxyCount?: number;
  recentPatients?: RecentPatient[];
  unreadCounts?: { messages: number; todos: number };
}) {
  const navItems = useNavItems(unreadCounts);
  const { isMobile, state } = useSidebar();
  const translations = useTranslations();
  const { dashboard: t } = translations;
  const isCollapsed = state === "collapsed";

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
                to="/dashboard"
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
                to={supportRoutes.queue()}
                discover="none"
                prefetch="intent"
              >
                <ListTodoIcon className="size-4" aria-hidden />
                <span>{t.caregiver.quickActions.openQueue}</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-auto min-h-11 flex-col gap-1 py-2 text-[11px]"
              asChild
            >
              <Link
                to={supportRoutes.patients()}
                discover="none"
                prefetch="intent"
              >
                <UserPlusIcon className="size-4" aria-hidden />
                <span>{t.sidebarCaregiver.items.myPatients}</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-auto min-h-11 flex-col gap-1 py-2 text-[11px]"
              asChild
            >
              <Link
                to={supportRoutes.messages()}
                discover="none"
                prefetch="intent"
              >
                <MessageSquareIcon className="size-4" aria-hidden />
                <span>{t.sidebarCaregiver.items.messages}</span>
              </Link>
            </Button>
          </div>
        )}

        <div>
          <SidebarMenu className="space-y-1">
            {navItems.map((item) => (
              <SidebarNavItem key={item.to} item={item} />
            ))}
          </SidebarMenu>
        </div>

        {!isCollapsed && (
          <div className="space-y-2 px-2">
            <SidebarSeparator className="mx-0" />
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={t.sidebarCaregiver.proxyPatients}
                >
                  <Link
                    to={supportRoutes.hub()}
                    className="flex w-full items-center gap-3 text-sm"
                    discover="none"
                    prefetch="intent"
                  >
                    <UsersIcon className="size-4 shrink-0" aria-hidden />
                    <span className="truncate font-medium">
                      {t.sidebarCaregiver.proxyPatientsCountTemplate.replace(
                        "{count}",
                        String(proxyCount),
                      )}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </div>
        )}

        {recentPatients.length > 0 && !isCollapsed && (
          <div className="space-y-3 px-2">
            <SidebarSeparator className="mx-0" />
            <p className="px-2 font-semibold text-[10px] text-muted-foreground uppercase tracking-wider">
              {t.sidebarCaregiver?.recentPatients ?? "Recent Patients"}
            </p>
            <SidebarMenu className="space-y-1">
              {recentPatients.map((patient) => (
                <SidebarMenuItem key={patient.id}>
                  <SidebarMenuButton asChild tooltip={patient.name}>
                    <Link
                      to={supportPatientRoutes.workspace(patient.id)}
                      className="flex h-auto min-h-11 flex-col items-start gap-0 py-2"
                      discover="none"
                      prefetch="intent"
                    >
                      <div className="flex w-full items-center gap-2">
                        <UserCircleIcon
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden
                        />
                        <span className="flex-1 truncate font-medium text-xs">
                          {patient.name}
                        </span>
                        {patient.unreadMessages &&
                          patient.unreadMessages > 0 && (
                            <div className="size-1.5 rounded-full bg-primary" />
                          )}
                      </div>
                      {patient.diagnosis && (
                        <span className="ms-5 max-w-[120px] truncate text-[10px] text-muted-foreground">
                          {patient.diagnosis}
                        </span>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </div>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
