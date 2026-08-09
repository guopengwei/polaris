import { isAdminRole } from "~/lib/constants/roles";

export const DEFAULT_SIGN_IN_REDIRECT = "/dashboard" as const;
export const ADMIN_SIGN_IN_REDIRECT = "/admin" as const;

function getPathname(value: string) {
  const cutIndex = value.search(/[?#]/);
  return cutIndex === -1 ? value : value.slice(0, cutIndex);
}

export function sanitizeRedirectPath(
  candidate: string | null | undefined,
): string | null {
  if (!candidate) return null;

  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed.includes("\n") || trimmed.includes("\r")) return null;

  return trimmed;
}

export function resolvePostSignInRedirectTarget({
  role,
  nextPath,
}: {
  role: unknown;
  nextPath: string | null;
}): string {
  const safeNext = sanitizeRedirectPath(nextPath);

  if (isAdminRole(role)) {
    const safePathname = safeNext ? getPathname(safeNext) : null;
    if (safeNext && safePathname && safePathname !== DEFAULT_SIGN_IN_REDIRECT) {
      return safeNext;
    }
    return ADMIN_SIGN_IN_REDIRECT;
  }

  if (safeNext?.startsWith(ADMIN_SIGN_IN_REDIRECT)) {
    return DEFAULT_SIGN_IN_REDIRECT;
  }

  return safeNext ?? DEFAULT_SIGN_IN_REDIRECT;
}

export function resolvePostProfileRedirectTarget(
  candidate: string | null | undefined,
): string {
  return sanitizeRedirectPath(candidate) ?? DEFAULT_SIGN_IN_REDIRECT;
}

export function buildPostSignInRedirectUrl(nextPath: string): string {
  return `/auth/post-sign-in?next=${encodeURIComponent(nextPath)}`;
}
