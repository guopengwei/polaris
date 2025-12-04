import { href, Outlet, redirect } from "react-router";
import { getServerSession } from "~/lib/auth/auth.server";
import { isValidUserRole } from "~/lib/constants/roles";
import type { Route } from "./+types/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getServerSession(request);
  const url = new URL(request.url);
  const isCompleteProfileRoute = url.pathname === "/auth/complete-profile";
  const needsProfileCompletion =
    !!session?.user && !isValidUserRole(session.user.role);

  if (session) {
    if (needsProfileCompletion && !isCompleteProfileRoute) {
      throw redirect(`${href("/auth/complete-profile")}?reason=role_required`);
    }

    if (!needsProfileCompletion && !isCompleteProfileRoute) {
      throw redirect(href("/dashboard"));
    }
  }

  if (!session && isCompleteProfileRoute) {
    throw redirect(href("/auth/sign-in"));
  }

  if (session && !needsProfileCompletion && isCompleteProfileRoute) {
    throw redirect(href("/dashboard"));
  }

  return null;
}

export default function AuthLayout() {
  return <Outlet />;
}
