import type { LucideIcon } from "lucide-react";
import {
  ActivityIcon,
  CalendarClockIcon,
  FileTextIcon,
  FlaskConicalIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  NotebookPenIcon,
  ScaleIcon,
  SearchIcon,
  SparklesIcon,
  StethoscopeIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { href, NavLink, useMatch } from "react-router";

import {
  Sidebar,
  SidebarContent,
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
  const t = translations.dashboard.sidebar?.items;
  return [
    {
      label: t?.overview ?? "Overview",
      to: href("/dashboard"),
      icon: LayoutDashboardIcon,
      end: true,
    },
    {
      label: t?.documents ?? "Document Hub",
      to: href("/dashboard/documents"),
      icon: FileTextIcon,
    },
    {
      label: t?.selfReports ?? "Self Reports",
      to: href("/dashboard/self-reports"),
      icon: NotebookPenIcon,
    },
    {
      label: t?.timeline ?? "Timeline",
      to: href("/dashboard/timeline"),
      icon: CalendarClockIcon,
    },
    {
      label: t?.biomarkers ?? "Biomarkers",
      to: href("/dashboard/biomarkers"),
      icon: ActivityIcon,
    },
    {
      label: t?.guidelines ?? "Guidelines",
      to: "/dashboard/guidelines",
      icon: ScaleIcon,
    },
    {
      label: translations.dashboard.getSecondOpinion,
      to: "/dashboard/second-opinion",
      icon: StethoscopeIcon,
    },
    {
      label: t?.deepSearch ?? "Deep Search",
      to: "/dashboard/deep-search",
      icon: SearchIcon,
    },
    {
      label: t?.trials ?? "Trials",
      to: "/dashboard/trials",
      icon: FlaskConicalIcon,
    },
    {
      label: t?.assistant ?? "Assistant",
      to: "/dashboard/assistant",
      icon: SparklesIcon,
    },
    {
      label: t?.todos ?? "To Do List",
      to: href("/dashboard/todos"),
      icon: ListTodoIcon,
    },
    {
      label: t?.supportTeam ?? "Support Team",
      to: href("/dashboard/caregivers"),
      icon: UsersIcon,
    },
    {
      label: t?.marketplace ?? "R&D Contribution",
      to: "/dashboard/data-marketplace",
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
      <SidebarContent className="space-y-6 overflow-y-auto px-2 py-4 pt-16">
        <SidebarMenu className="space-y-1">
          {navItems.map((item) => (
            <SidebarNavItem key={item.to} item={item} />
          ))}
        </SidebarMenu>
      </SidebarContent>
    </Sidebar>
  );
}
