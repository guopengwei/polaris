import type { MiddlewareFunction, RouterContextProvider } from "react-router";
import { createContext, data, href, redirect } from "react-router";
import { type AuthServerSession, serverAuth } from "~/lib/auth/auth.server";
import { isValidUserRole } from "~/lib/constants/roles";
import { env as appEnv } from "~/lib/env.server";

export const authContext = createContext<AuthServerSession>();

// Get current session explicitly from request headers
export async function getCurrentSession(
  headers: Headers,
): Promise<AuthServerSession> {
  try {
    const session = await serverAuth.api.getSession({ headers });
    return session;
  } catch (error) {
    console.error("Error getting session:", error);
    return null;
  }
}

// Get current user (nullable) - explicit header-based auth
export async function getCurrentUser(headers: Headers) {
  const session = await getCurrentSession(headers);
  return session?.user ?? null;
}

// Require authenticated user - throws error if not found
export async function requireUser(
  headers: Headers,
): Promise<NonNullable<AuthServerSession>> {
  const session = await getCurrentSession(headers);
  const accept = headers.get("accept") || "";

  if (!session) {
    // Heuristic: if the client expects HTML, assume a navigation and
    // redirect to the sign-in page; otherwise signal API-style 401.
    if (/\btext\/html\b/.test(accept)) {
      throw redirect(href("/auth/sign-in"));
    }
    throw data({ error: "Unauthorized" }, { status: 401 });
  }

  if (!session.user || !isValidUserRole(session.user.role)) {
    if (/\btext\/html\b/.test(accept)) {
      throw redirect(`${href("/auth/complete-profile")}?reason=role_required`);
    }
    throw data({ error: "Profile incomplete" }, { status: 403 });
  }

  return session;
}

function toEpochMillis(value: unknown) {
  if (!value) return 0;
  if (value instanceof Date) {
    return value.getTime();
  }
  if (typeof value === "number") {
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }
  if (typeof value === "string") {
    const numeric = Number(value);
    if (!Number.isNaN(numeric)) {
      return numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
    }
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return 0;
}

export async function ensureFreshSession(
  request: Request,
): Promise<NonNullable<AuthServerSession>> {
  const session = await requireUser(request.headers);
  const freshnessWindowMs = appEnv.SESSION_FRESH_AGE_SECONDS * 1000;

  if (freshnessWindowMs <= 0) {
    return session;
  }

  const lastTouched =
    toEpochMillis(session.session?.updatedAt) ||
    toEpochMillis(session.session?.createdAt);
  const isFresh =
    lastTouched > 0 && Date.now() - lastTouched <= freshnessWindowMs;

  if (!isFresh) {
    const url = new URL(request.url);
    const redirectTo = `${url.pathname}${url.search}`;
    throw redirect(
      `${href("/auth/sign-in")}?reason=reauth&redirectTo=${encodeURIComponent(
        redirectTo,
      )}`,
    );
  }

  return session;
}

async function processSession(
  request: Request,
  context: Readonly<RouterContextProvider>,
  requireLogin = false,
): Promise<AuthServerSession> {
  const session = await serverAuth.api.getSession({
    headers: request.headers,
  });

  if (requireLogin && !session?.user) {
    const url = new URL(request.url);
    const pathname = url.pathname || "/";
    throw redirect(
      `${href("/auth/sign-in")}?redirectTo=${encodeURIComponent(pathname)}`,
    );
  }

  context.set(authContext, session);
  return session;
}

// NOTE: Middleware works for loaders but NOT for actions (React Router v7 bug)
// Actions with middleware enabled don't execute their handler code
// WORKAROUND: Disable middleware on routes with actions, use manual auth checks
export const requireAuth: MiddlewareFunction = async (
  { request, context },
  next,
) => {
  await processSession(request, context, true);
  return await next();
};
