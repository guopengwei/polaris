import type { LucideIcon } from "lucide-react";
import {
  ActivityIcon,
  CalendarClockIcon,
  FileTextIcon,
  FlaskConicalIcon,
  LayoutDashboardIcon,
  NotebookPenIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { href, NavLink, useMatch } from "react-router";

import { AppLogo } from "~/components/app-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar";
import { UserNav } from "~/components/user-nav";
import type { patientProfiles } from "~/lib/database/schema";

type SidebarProps = ComponentProps<typeof Sidebar>;
type PatientProfile = typeof patientProfiles.$inferSelect | undefined;

type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
};

const navItems: NavItem[] = [
  {
    label: "Overview",
    to: href("/dashboard"),
    icon: LayoutDashboardIcon,
    end: true,
  },
  {
    label: "Assistant",
    to: "/dashboard/assistant",
    icon: SparklesIcon,
  },
  {
    label: "Trials",
    to: "/dashboard/trials",
    icon: FlaskConicalIcon,
  },
  {
    label: "Guidelines",
    to: "/dashboard/guidelines",
    icon: ScaleIcon,
  },
  {
    label: "Data Marketplace",
    to: "/dashboard/data-marketplace",
    icon: SparklesIcon,
  },
  {
    label: "Share Rooms",
    to: "/dashboard/share-rooms",
    icon: ShieldCheckIcon,
  },
  {
    label: "Documents",
    to: href("/dashboard/documents"),
    icon: FileTextIcon,
  },
  {
    label: "Timeline",
    to: href("/dashboard/timeline"),
    icon: CalendarClockIcon,
  },
  {
    label: "Biomarkers",
    to: href("/dashboard/biomarkers"),
    icon: ActivityIcon,
  },
  {
    label: "Self Reports",
    to: href("/dashboard/self-reports"),
    icon: NotebookPenIcon,
  },
];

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
  profile,
  ...props
}: SidebarProps & { profile?: PatientProfile }) {
  const carePlanVersion = profile?.carePlanVersion ?? 1;
  const diagnosis = profile?.primaryDiagnosis ?? "Active care plan";

  return (
    <Sidebar
      variant="inset"
      className="group-data-[side=left]:border-border/40"
      {...props}
    >
      <SidebarHeader className="border-border/40 border-b">
        <div className="flex items-center gap-3 px-3 py-4">
          <AppLogo />
          <div className="flex flex-col text-xs">
            <span className="font-semibold text-muted-foreground uppercase tracking-wide">
              Patient Hub
            </span>
            <span className="text-muted-foreground/80">
              Care plan v{carePlanVersion}
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="space-y-6 overflow-y-auto px-2 py-4">
        <SidebarMenu className="space-y-1">
          {navItems.map((item) => (
            <SidebarNavItem key={item.to} item={item} />
          ))}
        </SidebarMenu>

        <div className="mx-1 rounded-lg border border-border/60 bg-sidebar-accent/40 p-3 text-sidebar-foreground shadow-sm">
          <p className="font-medium text-sm">Primary diagnosis</p>
          <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
            {diagnosis}
          </p>
        </div>
      </SidebarContent>

      <SidebarFooter className="border-border/40 border-t px-3 py-3">
        <UserNav />
      </SidebarFooter>
    </Sidebar>
  );
}
