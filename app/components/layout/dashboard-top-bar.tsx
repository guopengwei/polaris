import { CircleFadingPlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Breadcrumbs } from "~/components/layout/breadcrumbs";
import { Container } from "~/components/layout/container";
import { Button } from "~/components/ui/button";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { UserNav } from "~/components/user-nav";
import { useTranslations } from "~/lib/i18n/context";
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
          "sticky top-0 z-app-header border-border/60 border-b bg-background/60 px-4 pt-safe backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6 lg:px-8 print:hidden",
          className,
        )}
      >
        <Container maxWidth="120rem" align="start" padding="none">
          <div className="flex h-12 items-center justify-between gap-3 md:h-14">
            <div className="flex flex-1 items-center gap-3 text-sm">
              {!isDashboardRoot ? (
                <MobileBackButton className="md:hidden" />
              ) : (
                <SidebarTrigger className="-ml-1.5 md:hidden" />
              )}
              <SidebarTrigger className="-ml-1.5 hidden md:flex" />
              <Separator
                orientation="vertical"
                className="hidden h-5 md:block"
              />
              <div className="hidden md:block">
                <Breadcrumbs />
              </div>
            </div>

            {/* Mobile Title */}
            <div className="-translate-x-1/2 absolute left-1/2 truncate font-semibold text-sm md:hidden">
              <Breadcrumbs mobileOnly />
            </div>

            <div className="flex flex-1 items-center justify-end gap-2">
              {beforeActions}
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="hidden sm:inline-flex"
              >
                <Link to="/dashboard/todos" aria-label={todosLabel}>
                  <CircleFadingPlusIcon />
                </Link>
              </Button>
              <ColorSchemeToggle className="hidden sm:flex" />
              <LanguageSwitcher size="sm" className="hidden sm:flex" />
              <UserNav />
              {afterActions}
            </div>
          </div>
        </Container>
      </header>
      {children ? (
        <div className="border-border/60 border-b bg-background/40 px-4 py-2 sm:px-6 md:py-3 lg:px-8 print:hidden">
          <Container maxWidth="120rem" align="start" padding="none">
            <div className="flex flex-col gap-3">{children}</div>
          </Container>
        </div>
      ) : null}
    </>
  );
}
