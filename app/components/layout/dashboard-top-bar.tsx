import { CircleFadingPlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { AuthenticatedAppBar } from "~/components/layout/authenticated-app-bar";
import { Breadcrumbs } from "~/components/layout/breadcrumbs";
import { Container } from "~/components/layout/container";
import { Button } from "~/components/ui/button";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { UserNav } from "~/components/user-nav";
import { useTranslations } from "~/lib/i18n/context";
import { patientRoutes } from "~/lib/routes";

export function DashboardTopBar({
  beforeActions,
  afterActions,
  mobileContext,
  mobileRootPaths = ["/dashboard"],
  mobileNavigation = "contextual",
  showTasksAction = true,
  children,
  className,
}: {
  beforeActions?: ReactNode;
  afterActions?: ReactNode;
  mobileContext?: ReactNode;
  mobileRootPaths?: string[];
  mobileNavigation?: "contextual" | "menu";
  showTasksAction?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const location = useLocation();
  const translations = useTranslations();
  const todosLabel = translations.dashboard.bottomNav.items.todos;
  const normalizedPath = location.pathname.replace(/\/$/, "") || "/";
  const isDashboardRoot = mobileRootPaths.some(
    (path) => (path.replace(/\/$/, "") || "/") === normalizedPath,
  );

  return (
    <>
      <AuthenticatedAppBar
        containerWidth="fluid"
        className={className}
        leading={
          <>
            {mobileNavigation === "contextual" && !isDashboardRoot ? (
              <MobileBackButton className="size-11 md:hidden" />
            ) : (
              <SidebarTrigger className="size-11 md:hidden" />
            )}
            <SidebarTrigger className="hidden size-9 md:inline-flex" />
            <Separator
              orientation="vertical"
              className="ms-2 hidden h-5 md:block"
            />
          </>
        }
        title={
          <>
            <span className="md:hidden">
              <Breadcrumbs mobileOnly />
            </span>
            <span className="hidden md:block">
              <Breadcrumbs />
            </span>
          </>
        }
        actions={
          <>
            {beforeActions}
            {showTasksAction ? (
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="hidden sm:inline-flex sm:size-10"
              >
                <Link to={patientRoutes.tasks()} aria-label={todosLabel}>
                  <CircleFadingPlusIcon aria-hidden />
                </Link>
              </Button>
            ) : null}
            <ColorSchemeToggle className="hidden sm:inline-flex sm:size-10" />
            {afterActions}
          </>
        }
        accountAction={<UserNav />}
      />
      {mobileContext ? (
        <div
          data-slot="dashboard-mobile-context"
          className="border-border/70 border-b bg-background md:hidden print:hidden"
        >
          <Container maxWidth="none" align="start" padding="none">
            <section
              aria-label={translations.dashboard.sidebar.patientHub}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users must be able to scroll the mobile context strip.
              tabIndex={0}
              className="overflow-x-auto overscroll-x-contain"
            >
              {mobileContext}
            </section>
          </Container>
        </div>
      ) : null}
      {children ? (
        <div
          data-slot="dashboard-desktop-context"
          className="hidden px-4 pb-3 sm:px-6 md:block md:pb-4 lg:px-8 print:hidden"
        >
          <Container maxWidth="none" align="start" padding="none">
            <div className="rounded-2xl border border-border/60 bg-background px-3 py-3 shadow-sm sm:px-4">
              <div className="flex flex-col gap-3">{children}</div>
            </div>
          </Container>
        </div>
      ) : null}
    </>
  );
}
