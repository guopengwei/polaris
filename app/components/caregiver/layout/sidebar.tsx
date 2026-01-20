import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboardIcon,
  ListTodoIcon,
  MessageSquareIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { Link, NavLink, useMatch } from "react-router";

import { AppLogo } from "~/components/app-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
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
  const t = useTranslations().dashboard.sidebarCaregiver.items;
  return [
    {
      label: t.overview,
      to: "/dashboard/caregiver/overview",
      icon: LayoutDashboardIcon,
      end: true,
    },
    {
      label: t.myPatients,
      to: "/dashboard/patients",
      icon: UsersIcon,
    },
    {
      label: t.todos,
      to: "/dashboard/todos",
      icon: ListTodoIcon,
    },
    {
      label: t.messages,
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

export function SupportTeamSidebar({
  patientCount: _patientCount = 0,
  ...props
}: SidebarProps & { patientCount?: number }) {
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
