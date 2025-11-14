import type { LucideIcon } from "lucide-react";
import {
  HeartHandshakeIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { NavLink, useMatch } from "react-router";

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
  const t = useTranslations().dashboard.sidebarCaregiver;
  const navItems = useNavItems();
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
              {t?.supportHub ?? "Support Team Hub"}
            </span>
            <span className="text-muted-foreground/80">
              {(t?.patientsCountTemplate ?? "Patients ({count})").replace(
                "{count}",
                String(patientCount),
              )}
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
          <div className="flex items-center gap-2">
            <HeartHandshakeIcon className="size-4 text-primary" aria-hidden />
            <p className="font-medium text-sm">
              {t?.roleCard.title ?? "Support Team Role"}
            </p>
          </div>
          <p className="mt-2 text-muted-foreground text-xs leading-relaxed">
            {t?.roleCard.description ??
              "You have access to patient health data and can communicate securely via messaging."}
          </p>
        </div>
      </SidebarContent>

      <SidebarFooter className="border-border/40 border-t px-3 py-3">
        <UserNav />
      </SidebarFooter>
    </Sidebar>
  );
}
