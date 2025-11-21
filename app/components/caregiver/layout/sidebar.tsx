import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboardIcon,
  ListTodoIcon,
  MessageSquareIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { NavLink, useMatch } from "react-router";

import {
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar";
import { useTranslations } from "~/lib/i18n/context";

type SidebarProps = ComponentProps<typeof Sidebar>;

type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
};

function useNavItems(): NavItem[] {
  const t = useTranslations().dashboard.sidebarCaregiver?.items;
  return [
    {
      label: t?.overview ?? "Overview",
      to: "/dashboard/caregiver",
      icon: LayoutDashboardIcon,
      end: true,
    },
    {
      label: t?.myPatients ?? "My Patients",
      to: "/dashboard/patients",
      icon: UsersIcon,
    },
    {
      label: t?.todos ?? "To Do List",
      to: "/dashboard/todos",
      icon: ListTodoIcon,
    },
    {
      label: t?.messages ?? "Messages",
      to: "/dashboard/messages",
      icon: MessageSquareIcon,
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

export function CaregiverSidebar({
  patientCount = 0,
  ...props
}: SidebarProps & { patientCount?: number }) {
  const _t = useTranslations().dashboard.sidebarCaregiver;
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
