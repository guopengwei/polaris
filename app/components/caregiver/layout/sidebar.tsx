import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboardIcon,
  ListTodoIcon,
  MessageSquareIcon,
  PlusIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { Link, NavLink, useMatch } from "react-router";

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
  const { isMobile } = useSidebar();
  const { dashboard: t } = useTranslations();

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
        {isMobile && (
          <div className="grid grid-cols-3 gap-2 px-2 pb-4">
            <Button
              variant="outline"
              size="sm"
              className="h-auto flex-col gap-1 py-2 text-[10px]"
              asChild
            >
              <Link to="/dashboard/documents">
                <PlusIcon className="size-4" />
                <span>{t.uploadDocument}</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-auto flex-col gap-1 py-2 text-[10px]"
              asChild
            >
              <Link to="/dashboard/patients">
                <UserPlusIcon className="size-4" />
                <span>{t.sidebarCaregiver.items.myPatients}</span>
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-auto flex-col gap-1 py-2 text-[10px]"
              asChild
            >
              <Link to="/dashboard/messages">
                <MessageSquareIcon className="size-4" />
                <span>{t.sidebarCaregiver.items.messages}</span>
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
