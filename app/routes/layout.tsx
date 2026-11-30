import { CircleFadingPlusIcon } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import { href, Link, Outlet, redirect, useLocation } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { AuthenticatedAppBar } from "~/components/layout/authenticated-app-bar";
import { Container } from "~/components/layout/container";
import { CreditBalanceBadge } from "~/components/layout/credit-balance-badge";
import { NavigationFocusManager } from "~/components/navigation-focus-manager";
import { Button } from "~/components/ui/button";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
import { PageTransition } from "~/components/ui/page-transition";
import { TooltipProvider } from "~/components/ui/tooltip";
import { UserNav } from "~/components/user-nav";
import { isPatientRole, isValidUserRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation } from "~/lib/i18n/format";
import { patientRoutes } from "~/lib/routes";
import { getCreditBalance } from "~/lib/services/credits.server";
import { showToast } from "~/lib/toast.client";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireUser(request);
  const { user } = session;

  if (!isValidUserRole(user.role)) {
    throw redirect("/auth/complete-profile?reason=role_required");
  }

  const creditSummary = isPatientRole(user.role)
    ? await getCreditBalance(user.id)
    : null;

  return {
    ...session,
    creditSummary: creditSummary
      ? {
          balance: creditSummary.balance,
          freeTrialRemaining: creditSummary.freeTrialRemaining,
        }
      : null,
  };
}

export default function AuthenticatedLayout({
  loaderData,
}: Route.ComponentProps) {
  const { language } = useI18n();
  const { dashboard: dashboardT } = useTranslations();
  const location = useLocation();
  const isDashboardRoute = location.pathname.startsWith("/dashboard");
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isFullShellRoute = isDashboardRoute || isAdminRoute;
  const settingsMenu = dashboardT.settings.menu;
  const settingsSection = location.pathname.split("/")[2] ?? "account";
  const settingsTitle =
    {
      account: settingsMenu.account,
      credits: settingsMenu.credits,
      appearance: settingsMenu.appearance,
      language: settingsMenu.language,
      connections: settingsMenu.connections,
      notifications: settingsMenu.notifications,
      "email-notifications": settingsMenu.notifications,
      sessions: settingsMenu.sessions,
      password: settingsMenu.password,
    }[settingsSection] ?? settingsMenu.title;
  const userRole = loaderData.user.role;
  const showCreditBalance =
    isPatientRole(userRole) && loaderData.creditSummary !== null;
  const paidCredits = loaderData.creditSummary?.balance ?? 0;
  const freeTrialCredits = loaderData.creditSummary?.freeTrialRemaining ?? 0;
  const layoutRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const previousCreditTotalRef = useRef<number | null>(null);
  const defaultHeaderHeight = isFullShellRoute
    ? "env(safe-area-inset-top)"
    : "calc(env(safe-area-inset-top) + 4rem)";

  useEffect(() => {
    const layoutRoot = layoutRef.current;
    if (!layoutRoot) return;

    if (isFullShellRoute) {
      layoutRoot.style.setProperty(
        "--app-header-height",
        "env(safe-area-inset-top)",
      );
      return;
    }

    const header = headerRef.current;
    if (!header) return;

    const updateHeaderHeight = () => {
      layoutRoot.style.setProperty(
        "--app-header-height",
        `${header.getBoundingClientRect().height}px`,
      );
    };

    updateHeaderHeight();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateHeaderHeight, { passive: true });
      return () => {
        window.removeEventListener("resize", updateHeaderHeight);
      };
    }

    const observer = new ResizeObserver(updateHeaderHeight);
    observer.observe(header);
    return () => {
      observer.disconnect();
    };
  }, [isFullShellRoute]);

  useEffect(() => {
    if (!showCreditBalance) {
      previousCreditTotalRef.current = null;
      return;
    }

    const totalCredits = paidCredits + freeTrialCredits;
    const previousTotal = previousCreditTotalRef.current;
    previousCreditTotalRef.current = totalCredits;

    if (previousTotal === null || previousTotal <= totalCredits) {
      return;
    }

    const deductedCredits = previousTotal - totalCredits;
    const balanceT = dashboardT.billing.balance;
    void showToast("info", balanceT.creditDeductedToastTitle, {
      description: formatCountTranslation(
        balanceT.creditDeductedToastMessage,
        deductedCredits,
        language,
      ),
      id: "credit-deduction-toast",
    });
  }, [
    dashboardT.billing.balance,
    freeTrialCredits,
    paidCredits,
    showCreditBalance,
    language,
  ]);

  const todosLabel = dashboardT.bottomNav.items.todos;

  return (
    <TooltipProvider>
      <div
        ref={layoutRef}
        style={
          {
            "--app-header-height": defaultHeaderHeight,
          } as CSSProperties
        }
      >
        {isFullShellRoute ? null : (
          <AuthenticatedAppBar
            headerRef={headerRef}
            desktopPresentation="flat"
            leading={
              <>
                <MobileBackButton
                  className="size-11 md:hidden"
                  fallbackTo={href("/dashboard")}
                />
                <Link
                  to={href("/dashboard")}
                  discover="none"
                  className="hidden items-center gap-2 md:flex"
                >
                  <AppLogo compact />
                </Link>
              </>
            }
            title={<span className="truncate">{settingsTitle}</span>}
            actions={
              <>
                {showCreditBalance ? (
                  <CreditBalanceBadge
                    balance={paidCredits}
                    freeTrialCredits={freeTrialCredits}
                    className="hidden md:inline-flex"
                  />
                ) : null}
                <Button
                  variant="ghost"
                  size="icon"
                  asChild
                  className="hidden md:inline-flex"
                >
                  <Link
                    to={patientRoutes.tasks()}
                    discover="none"
                    aria-label={todosLabel}
                  >
                    <CircleFadingPlusIcon />
                  </Link>
                </Button>
                <ColorSchemeToggle className="hidden md:inline-flex" />
              </>
            }
            accountAction={<UserNav />}
          />
        )}
        <main
          id="app-main-content"
          tabIndex={-1}
          className="w-full"
          data-authenticated-surface
        >
          {isFullShellRoute ? (
            <PageTransition type="fade" duration={250}>
              <Outlet />
            </PageTransition>
          ) : (
            <Container maxWidth="120rem" padding="app" className="pb-8">
              <PageTransition type="fade" duration={250}>
                <Outlet />
              </PageTransition>
            </Container>
          )}
        </main>
        <NavigationFocusManager />
      </div>
    </TooltipProvider>
  );
}
