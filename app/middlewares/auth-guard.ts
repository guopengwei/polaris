import { AsyncLocalStorage } from "node:async_hooks";
import type { MiddlewareFunction, RouterContextProvider } from "react-router";
import { createContext, href, redirect } from "react-router";
import { type AuthServerSession, serverAuth } from "~/lib/auth/auth.server";
import { env as appEnv } from "~/lib/env.server";

const authStorage = new AsyncLocalStorage<AuthServerSession>();
export const authContext = createContext<AuthServerSession>();

export function getCurrentSession(): AuthServerSession {
  return authStorage.getStore() ?? null;
}

export function getCurrentUser() {
  const session = getCurrentSession();
  return session?.user ?? null;
}

export function requireUser(): NonNullable<AuthServerSession> {
  const session = getCurrentSession();
  if (!session) {
    throw new Error(
      "requireUser() called but no authenticated user found. " +
        "This indicates a programming error - make sure you're using " +
        "requireAuth middleware on this route!",
    );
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

export function ensureFreshSession(
  request: Request,
): NonNullable<AuthServerSession> {
  const session = requireUser();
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

export const requireAuth: MiddlewareFunction = async (
  { request, context },
  next,
) => {
  const session = await processSession(request, context, true);
  return authStorage.run(session, next);
};
