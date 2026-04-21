import type * as React from "react";
import { Link } from "react-router";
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
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar className="group-data-[side=left]:border-border/40" {...props}>
      <SidebarHeader className="border-sidebar-border/60 border-b pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link
                to="/admin"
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
      <SidebarContent className="overflow-y-auto px-2 pb-4">
        <NavMain />
      </SidebarContent>
      <SidebarFooter className="border-sidebar-border/60 border-t pt-3">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
