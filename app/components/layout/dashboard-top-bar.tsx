import { CircleFadingPlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { Breadcrumbs } from "~/components/layout/breadcrumbs";
import { Container } from "~/components/layout/container";
import { Button } from "~/components/ui/button";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { UserNav } from "~/components/user-nav";
import { useTranslations } from "~/lib/i18n/context";
import { patientRoutes } from "~/lib/routes";
import { cn } from "~/lib/utils";

export function DashboardTopBar({
  beforeActions,
  afterActions,
  children,
  className,
}: {
  beforeActions?: ReactNode;
  afterActions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const location = useLocation();
  const todosLabel = useTranslations().dashboard.bottomNav.items.todos;
  const isDashboardRoot =
    location.pathname === "/dashboard" || location.pathname === "/dashboard/";

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-app-header px-4 pt-safe pb-2 sm:px-6 lg:px-8 print:hidden",
          className,
        )}
      >
        <Container maxWidth="120rem" align="start" padding="none">
          <div className="relative flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background px-2 py-2 shadow-sm sm:px-3">
            <div className="flex flex-1 items-center gap-3 text-sm">
              {!isDashboardRoot ? (
                <MobileBackButton className="size-10 md:hidden" />
              ) : (
                <SidebarTrigger className="size-10 md:hidden" />
              )}
              <SidebarTrigger className="hidden size-9 md:inline-flex" />
              <Separator
                orientation="vertical"
                className="hidden h-5 md:block"
              />
              <div className="hidden md:block">
                <Breadcrumbs />
              </div>
            </div>

            {/* Mobile Title */}
            <div className="-translate-x-1/2 absolute left-1/2 max-w-[42%] truncate font-semibold text-sm md:hidden">
              <Breadcrumbs mobileOnly />
            </div>

            <div className="flex flex-1 items-center justify-end gap-2">
              {beforeActions}
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="hidden sm:inline-flex sm:size-10"
              >
                <Link to={patientRoutes.tasks()} aria-label={todosLabel}>
                  <CircleFadingPlusIcon />
                </Link>
              </Button>
              <ColorSchemeToggle className="hidden sm:inline-flex sm:size-10" />
              <UserNav />
              {afterActions}
            </div>
          </div>
        </Container>
      </header>
      {children ? (
        <div className="px-4 pb-3 sm:px-6 md:pb-4 lg:px-8 print:hidden">
          <Container maxWidth="120rem" align="start" padding="none">
            <div className="rounded-2xl border border-border/60 bg-background px-3 py-3 shadow-sm sm:px-4">
              <div className="flex flex-col gap-3">{children}</div>
            </div>
          </Container>
        </div>
      ) : null}
    </>
  );
}
