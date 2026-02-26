import type { LucideIcon } from "lucide-react";
import {
  ActivityIcon,
  CalendarClockIcon,
  CompassIcon,
  FileTextIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MessageSquareIcon,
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

function useNavItems(): NavItem[] {
  const translations = useTranslations();
  const t = translations.dashboard.sidebar.items;
  return [
    {
      label: t.overview,
      to: href("/dashboard"),
      icon: LayoutDashboardIcon,
      end: true,
    },
    {
      label: t.documents,
      to: href("/dashboard/documents"),
      icon: FileTextIcon,
    },
    {
      label: t.selfReports,
      to: href("/dashboard/self-reports"),
      icon: NotebookPenIcon,
    },
    {
      label: t.timeline,
      to: href("/dashboard/timeline"),
      icon: CalendarClockIcon,
    },
    {
      label: t.biomarkers,
      to: href("/dashboard/biomarkers"),
      icon: ActivityIcon,
    },
    {
      label: t.todos,
      to: href("/dashboard/todos"),
      icon: ListTodoIcon,
    },
    {
      label: t.messages,
      to: href("/dashboard/messages"),
      icon: MessageSquareIcon,
    },
    {
      label: t.supportTeam,
      to: href("/dashboard/caregivers"),
      icon: UsersIcon,
    },
    {
      label: t.explore,
      to: "/dashboard/explore",
      icon: CompassIcon,
    },
    {
      label: t.assistant,
      to: "/dashboard/assistant",
      icon: SparklesIcon,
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
  ...props
}: SidebarProps & { profile?: PatientProfile }) {
  const navItems = useNavItems();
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
                to="/dashboard"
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
              <Link to="/dashboard/documents" prefetch="intent">
                <PlusIcon className="size-4" />
                <span>{t.uploadDocument}</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-auto min-h-11 flex-col gap-1 py-2 text-[11px]"
              asChild
            >
              <Link to="/dashboard/caregivers" prefetch="intent">
                <UserPlusIcon className="size-4" />
                <span>{t.inviteSupportTeam}</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-auto min-h-11 flex-col gap-1 py-2 text-[11px]"
              asChild
            >
              <Link to="/dashboard/messages" prefetch="intent">
                <MessageSquareIcon className="size-4" />
                <span>{t.sidebar.items.messages}</span>
              </Link>
            </Button>
          </div>
        )}
        <SidebarMenu className="space-y-1">
          {navItems.map((item) => (
            <SidebarNavItem key={item.to} item={item} />
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
