import { href, Outlet, redirect } from "react-router";
import { getServerSession } from "~/lib/auth/auth.server";
import { resolvePostSignInRedirectTarget } from "~/lib/auth/redirects";
import { isValidUserRole } from "~/lib/constants/roles";
import type { Route } from "./+types/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getServerSession(request);
  const url = new URL(request.url);
  const isCompleteProfileRoute = url.pathname === "/auth/complete-profile";
  const isPostSignInRoute = url.pathname === "/auth/post-sign-in";
  const isReauthentication =
    url.pathname === "/auth/sign-in" &&
    url.searchParams.get("reason") === "reauth";
  const needsProfileCompletion =
    !!session?.user && !isValidUserRole(session.user.role);

  if (session) {
    if (
      needsProfileCompletion &&
      !isCompleteProfileRoute &&
      !isPostSignInRoute
    ) {
      throw redirect(`${href("/auth/complete-profile")}?reason=role_required`);
    }

    if (
      !needsProfileCompletion &&
      !isReauthentication &&
      !isCompleteProfileRoute &&
      !isPostSignInRoute
    ) {
      throw redirect(
        resolvePostSignInRedirectTarget({
          role: session.user?.role,
          nextPath: null,
        }),
      );
    }
  }

  if (!session && isCompleteProfileRoute) {
    throw redirect(href("/auth/sign-in"));
  }

  if (session && !needsProfileCompletion && isCompleteProfileRoute) {
    throw redirect(
      resolvePostSignInRedirectTarget({
        role: session.user?.role,
        nextPath: null,
      }),
    );
  }

  return null;
}

export default function AuthLayout() {
  return <Outlet />;
}
