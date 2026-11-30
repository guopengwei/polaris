import type { MiddlewareFunction, RouterContextProvider } from "react-router";
import { createContext, data, href, redirect } from "react-router";
import { type AuthServerSession, serverAuth } from "~/lib/auth/auth.server";
import { isValidUserRole } from "~/lib/constants/roles";
import { env as appEnv } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";

const logger = /* @__PURE__ */ createLogger("auth-guard");

export const authContext = createContext<AuthServerSession>();

function isReactRouterDataRequest(url: string | null) {
  if (!url) return false;
  try {
    return new URL(url).pathname.endsWith(".data");
  } catch {
    return false;
  }
}

function getAuthRequestInfo(input: Request | Headers) {
  if (input instanceof Request) {
    return { headers: input.headers, url: input.url };
  }
  return { headers: input, url: null };
}

async function getRequestUiCopy(requestOrHeaders: Request | Headers) {
  const languageRequest =
    requestOrHeaders instanceof Request
      ? requestOrHeaders
      : new Request("http://localhost", { headers: requestOrHeaders });
  const { language } = await resolveRequestLanguage(languageRequest);
  return getMergedDictionary(language);
}

// Get current session explicitly from request headers
export async function getCurrentSession(
  headers: Headers,
): Promise<AuthServerSession> {
  try {
    const session = await serverAuth.api.getSession({ headers });
    return session;
  } catch (error) {
    logger.error("Error getting session", undefined, error);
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
  requestOrHeaders: Request | Headers,
): Promise<NonNullable<AuthServerSession>> {
  const { headers, url } = getAuthRequestInfo(requestOrHeaders);
  const session = await getCurrentSession(headers);
  const accept = headers.get("accept") || "";
  const shouldRedirect =
    /\btext\/html\b/.test(accept) || isReactRouterDataRequest(url);

  if (!session) {
    if (shouldRedirect) {
      throw redirect(href("/auth/sign-in"));
    }
    const uiCopy = await getRequestUiCopy(requestOrHeaders);
    throw data(
      {
        error: uiCopy.common.messages.unauthorized,
        errorCode: "unauthorized",
      },
      { status: 401 },
    );
  }

  if (!session.user || !isValidUserRole(session.user.role)) {
    if (shouldRedirect) {
      throw redirect(`${href("/auth/complete-profile")}?reason=role_required`);
    }
    const uiCopy = await getRequestUiCopy(requestOrHeaders);
    throw data(
      {
        error: uiCopy.common.messages.profileIncomplete,
        errorCode: "profile_incomplete",
      },
      { status: 403 },
    );
  }

  if (session.user.isProxy) {
    const uiCopy = await getRequestUiCopy(requestOrHeaders);
    throw data(
      {
        error: uiCopy.common.messages.forbidden,
        errorCode: "proxy_authentication_forbidden",
      },
      { status: 403 },
    );
  }

  return session;
}

/**
 * Check if a session user has professional membership.
 * Better Auth's session type doesn't include custom DB columns like
 * `isProfessional`, so we use a runtime property check.
 */
export function isUserProfessional(
  user: NonNullable<AuthServerSession>["user"],
): boolean {
  return (
    !!user &&
    "isProfessional" in user &&
    Boolean((user as { isProfessional?: boolean }).isProfessional)
  );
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
  const session = await requireUser(request);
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
