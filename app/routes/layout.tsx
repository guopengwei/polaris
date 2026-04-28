import { CircleFadingPlusIcon } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import { href, Link, Outlet, redirect, useLocation } from "react-router";
import { toast } from "sonner";
import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { Container } from "~/components/layout/container";
import { CreditBalanceBadge } from "~/components/layout/credit-balance-badge";
import { Button } from "~/components/ui/button";
import { PageTransition } from "~/components/ui/page-transition";
import { ToastProvider } from "~/components/ui/toast";
import { UserNav } from "~/components/user-nav";
import { isPatientRole, isValidUserRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation } from "~/lib/i18n/format";
import { patientRoutes } from "~/lib/routes";
import { getCreditBalance } from "~/lib/services/credits.server";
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
    toast.info(balanceT.creditDeductedToastTitle, {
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
    <ToastProvider>
      <div
        ref={layoutRef}
        style={
          {
            "--app-header-height": defaultHeaderHeight,
          } as CSSProperties
        }
      >
        {isFullShellRoute ? null : (
          <header
            ref={headerRef}
            className="sticky top-0 z-app-header border-border/40 border-b bg-background pt-safe"
          >
            <Container
              maxWidth="120rem"
              className="grid grid-cols-2 items-center gap-x-3 gap-y-2 py-3 sm:flex sm:justify-between sm:gap-3 sm:py-4"
            >
              <Link
                to={href("/dashboard")}
                discover="none"
                className="flex items-center gap-2"
              >
                <AppLogo compact />
              </Link>
              <div className="flex items-center justify-end gap-2 sm:hidden">
                <Button variant="ghost" size="icon" asChild>
                  <Link
                    to={patientRoutes.tasks()}
                    discover="none"
                    aria-label={todosLabel}
                  >
                    <CircleFadingPlusIcon />
                  </Link>
                </Button>
                <UserNav />
              </div>
              <div className="col-span-2 flex flex-wrap items-center gap-2 sm:hidden">
                {showCreditBalance ? (
                  <CreditBalanceBadge
                    balance={paidCredits}
                    freeTrialCredits={freeTrialCredits}
                    className="max-w-full flex-wrap gap-x-2 gap-y-1"
                  />
                ) : null}
                <div className="ml-auto flex items-center gap-2">
                  <ColorSchemeToggle />
                </div>
              </div>
              <div className="hidden items-center gap-4 sm:flex">
                {showCreditBalance ? (
                  <CreditBalanceBadge
                    balance={paidCredits}
                    freeTrialCredits={freeTrialCredits}
                  />
                ) : null}
                <Button variant="ghost" size="icon" asChild>
                  <Link
                    to={patientRoutes.tasks()}
                    discover="none"
                    aria-label={todosLabel}
                  >
                    <CircleFadingPlusIcon />
                  </Link>
                </Button>
                <ColorSchemeToggle />
                <UserNav />
              </div>
            </Container>
          </header>
        )}
        <main className="w-full">
          {isFullShellRoute ? (
            <PageTransition type="fade" duration={250}>
              <Outlet />
            </PageTransition>
          ) : (
            <Container maxWidth="120rem" className="pb-8">
              <PageTransition type="fade" duration={250}>
                <Outlet />
              </PageTransition>
            </Container>
          )}
        </main>
      </div>
    </ToastProvider>
  );
}
