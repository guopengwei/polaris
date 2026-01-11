import type { LucideIcon } from "lucide-react";
import {
  ActivityIcon,
  CalendarClockIcon,
  FileTextIcon,
  FlaskConicalIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  MicroscopeIcon,
  NotebookPenIcon,
  ScaleIcon,
  SearchIcon,
  SparklesIcon,
  StethoscopeIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { href, Link, NavLink, useMatch } from "react-router";

import { AppLogo } from "~/components/app-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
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
      label: t.guidelines,
      to: "/dashboard/guidelines",
      icon: ScaleIcon,
    },
    {
      label: translations.dashboard.getSecondOpinion,
      to: "/dashboard/second-opinion",
      icon: StethoscopeIcon,
    },
    {
      label: t.deepSearch,
      to: "/dashboard/deep-search",
      icon: SearchIcon,
    },
    {
      label: t.molecularTumorBoard,
      to: "/dashboard/molecular-tumor-board",
      icon: MicroscopeIcon,
    },
    {
      label: t.trials,
      to: "/dashboard/trials",
      icon: FlaskConicalIcon,
    },
    {
      label: t.assistant,
      to: "/dashboard/assistant",
      icon: SparklesIcon,
    },
    {
      label: t.todos,
      to: href("/dashboard/todos"),
      icon: ListTodoIcon,
    },
    {
      label: t.supportTeam,
      to: href("/dashboard/caregivers"),
      icon: UsersIcon,
    },
    {
      label: t.marketplace,
      to: "/dashboard/rnd-contribution",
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

  return (
    <Sidebar
      variant="inset"
      className="group-data-[side=left]:border-border/40"
      {...props}
    >
      <SidebarHeader className="pb-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link to="/dashboard" prefetch="intent">
                <AppLogo />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="space-y-6 overflow-y-auto px-2 pb-4">
        <SidebarMenu className="space-y-1">
          {navItems.map((item) => (
            <SidebarNavItem key={item.to} item={item} />
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
