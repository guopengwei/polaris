import { data, href, Outlet, redirect } from "react-router";
import { AppHeader } from "~/components/admin/layout/header";
import { AppSidebar } from "~/components/admin/layout/sidebar";
import { Container } from "~/components/layout/container";
import { SidebarInset, SidebarProvider } from "~/components/ui/sidebar";
import { TooltipProvider } from "~/components/ui/tooltip";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  if (user.user.role !== "admin") throw redirect(href("/dashboard"));
  return data(user);
}

export default function AuthenticatedLayout(_: Route.ComponentProps) {
  return (
    <TooltipProvider>
      <SidebarProvider
        defaultOpen
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 56)",
            "--sidebar-width-icon": "3.5rem",
          } as React.CSSProperties
        }
      >
        <AppSidebar variant="inset" />
        <SidebarInset className="min-w-0">
          <AppHeader />
          <main
            id="app-main-content"
            tabIndex={-1}
            data-authenticated-surface
            className="flex flex-1 flex-col bg-background md:bg-muted/10"
          >
            <Container
              maxWidth="120rem"
              align="start"
              padding="app"
              className="flex min-w-0 flex-1 flex-col gap-4 py-4 md:gap-8 md:py-8"
            >
              <Outlet />
            </Container>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
