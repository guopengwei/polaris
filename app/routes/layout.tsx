import { CircleFadingPlusIcon } from "lucide-react";
import { href, Link, Outlet, redirect } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { QueryClientProviderWrapper } from "~/components/providers/query-client-provider";
import { Button } from "~/components/ui/button";
import { PageTransition } from "~/components/ui/page-transition";
import { ToastProvider } from "~/components/ui/toast";
import { UserNav } from "~/components/user-nav";
import { isValidUserRole } from "~/lib/constants/roles";
import { ThemeProvider } from "~/lib/hooks/use-theme";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/layout";

export const middleware = [requireAuth];

export async function loader(_: Route.LoaderArgs) {
  const session = requireUser();
  const { user } = session;

  if (!isValidUserRole(user.role)) {
    throw redirect("/auth/complete-profile?reason=role_required");
  }

  return session;
}

export default function AuthenticatedLayout(_: Route.ComponentProps) {
  return (
    <QueryClientProviderWrapper>
      <ThemeProvider>
        <ToastProvider>
          <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md">
            <div className="flex w-full items-center justify-between p-4 sm:px-10">
              <Link to={href("/dashboard")} className="flex items-center gap-2">
                <AppLogo />
              </Link>
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                  <Link to="/todos">
                    <CircleFadingPlusIcon />
                  </Link>
                </Button>
                <ColorSchemeToggle />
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
      </ThemeProvider>
    </QueryClientProviderWrapper>
  );
}
