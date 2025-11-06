import { href, Outlet, redirect } from "react-router";
import { getServerSession } from "~/lib/auth/auth.server";
import type { Route } from "./+types/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const session = await getServerSession(request);
  const url = new URL(request.url);
  const isCompleteProfileRoute = url.pathname === "/auth/complete-profile";

  if (session && !isCompleteProfileRoute) {
    throw redirect(href("/dashboard"));
  }

  if (!session && isCompleteProfileRoute) {
    throw redirect(href("/auth/sign-in"));
  }

  return null;
}

export default function AuthLayout() {
  return <Outlet />;
}
