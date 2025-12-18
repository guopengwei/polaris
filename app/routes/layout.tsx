import { CircleFadingPlusIcon, CoinsIcon, GiftIcon } from "lucide-react";
import { href, Link, Outlet, redirect } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { QueryClientProviderWrapper } from "~/components/providers/query-client-provider";
import { Button } from "~/components/ui/button";
import { PageTransition } from "~/components/ui/page-transition";
import { ToastProvider } from "~/components/ui/toast";
import { UserNav } from "~/components/user-nav";
import { isPatientRole, isValidUserRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { formatCountTranslation } from "~/lib/i18n/format";
import { getCreditBalance } from "~/lib/services/credits.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const session = await requireUser(request.headers);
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
  const userRole = loaderData.user.role;
  const showCreditBalance =
    isPatientRole(userRole) && loaderData.creditSummary !== null;
  const paidCredits = loaderData.creditSummary?.balance ?? 0;
  const freeTrialCredits = loaderData.creditSummary?.freeTrialRemaining ?? 0;

  return (
    <QueryClientProviderWrapper>
      <ToastProvider>
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md">
          <div className="flex w-full items-center justify-between p-4 sm:px-10">
            <Link to={href("/dashboard")} className="flex items-center gap-2">
              <AppLogo />
            </Link>
            <div className="flex items-center gap-4">
              {showCreditBalance ? (
                <CreditBalanceBadge
                  balance={paidCredits}
                  freeTrialCredits={freeTrialCredits}
                />
              ) : null}
              <Button variant="ghost" size="icon" asChild>
                <Link to="/dashboard/todos">
                  <CircleFadingPlusIcon />
                </Link>
              </Button>
              <ColorSchemeToggle />
              <LanguageSwitcher size="sm" />
              <UserNav />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[120rem] px-4 pb-8 sm:px-10 lg:px-12">
          <PageTransition type="fade" duration={250}>
            <Outlet />
          </PageTransition>
        </main>
      </ToastProvider>
    </QueryClientProviderWrapper>
  );
}

function CreditBalanceBadge({
  balance,
  freeTrialCredits,
}: {
  balance: number;
  freeTrialCredits: number;
}) {
  const t = useTranslations();
  const billingT = t.dashboard.billing.balance;

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 font-medium text-amber-800 text-xs dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
      <span className="inline-flex items-center gap-1">
        <CoinsIcon className="h-3.5 w-3.5" aria-hidden />
        {formatCountTranslation(billingT.compactLabel, balance)}
      </span>
      {freeTrialCredits > 0 && (
        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
          <GiftIcon className="h-3.5 w-3.5" aria-hidden />
          {formatCountTranslation(billingT.freeTrialBadge, freeTrialCredits)}
        </span>
      )}
    </div>
  );
}
