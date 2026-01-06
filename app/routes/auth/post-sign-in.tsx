import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";
import { serverAuth } from "~/lib/auth/auth.server";
import {
  DEFAULT_SIGN_IN_REDIRECT,
  resolvePostSignInRedirectTarget,
  sanitizeRedirectPath,
} from "~/lib/auth/redirects";
import { isValidUserRole } from "~/lib/constants/roles";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const nextCandidate =
    url.searchParams.get("next") ?? url.searchParams.get("redirectTo");
  const nextPath = sanitizeRedirectPath(nextCandidate);

  const session = await serverAuth.api.getSession({ headers: request.headers });

  if (!session?.user) {
    if (nextPath) {
      throw redirect(
        `/auth/sign-in?redirectTo=${encodeURIComponent(nextPath)}`,
      );
    }
    throw redirect("/auth/sign-in");
  }

  if (!isValidUserRole(session.user.role)) {
    const safeNext = nextPath ?? DEFAULT_SIGN_IN_REDIRECT;
    throw redirect(
      `/auth/complete-profile?reason=role_required&next=${encodeURIComponent(
        safeNext,
      )}`,
    );
  }

  throw redirect(
    resolvePostSignInRedirectTarget({ role: session.user.role, nextPath }),
  );
}

export default function PostSignInRoute() {
  return null;
}
