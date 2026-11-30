import type { rootFallbackCopy } from "../i18n/root-fallback-copy";

type ErrorCopy = typeof rootFallbackCopy;
type RouteErrorPayload = {
  error?: unknown;
  errorCode?: unknown;
  message?: unknown;
};
type ErrorInput =
  | { response: { status: number; statusText: string; data: unknown } }
  | { cause: unknown };

function resolveErrorCodeMessage(code: string, translations: ErrorCopy) {
  const { common, notFound } = translations;

  switch (code) {
    case "forbidden":
    case "proxy_authentication_forbidden":
    case "proxy_patient_access_denied":
      return common.messages.forbidden;
    case "invalid_request":
    case "proxy_patient_invalid_target":
    case "proxy_patient_owner_missing":
      return common.messages.invalidRequest;
    case "method_not_allowed":
      return common.messages.methodNotAllowed;
    case "profile_incomplete":
      return common.messages.profileIncomplete;
    case "proxy_patient_id_required":
      return common.messages.patientIdRequired;
    case "proxy_patient_limit_reached":
      return common.messages.tooManyRequests;
    case "proxy_patient_not_found":
      return notFound.pageNotFoundDetail;
    case "unauthorized":
      return common.messages.unauthorized;
    default:
      return null;
  }
}

function resolveRouteErrorMessage(
  payload: unknown,
  translations: ErrorCopy,
  fallback: string,
) {
  if (typeof payload === "string") {
    return resolveErrorCodeMessage(payload, translations) ?? payload;
  }

  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const routePayload = payload as RouteErrorPayload;

  if (typeof routePayload.message === "string" && routePayload.message) {
    return routePayload.message;
  }

  if (typeof routePayload.error === "string" && routePayload.error) {
    return (
      resolveErrorCodeMessage(routePayload.error, translations) ??
      routePayload.error
    );
  }

  if (
    typeof routePayload.errorCode === "string" &&
    routePayload.errorCode.length > 0
  ) {
    return (
      resolveErrorCodeMessage(routePayload.errorCode, translations) ?? fallback
    );
  }

  return fallback;
}

export function presentRouteError(
  input: ErrorInput,
  copy: ErrorCopy,
  development: boolean,
) {
  const boundary = copy.errors.boundary;
  if ("cause" in input) {
    const cause =
      development && input.cause instanceof Error ? input.cause : undefined;
    return {
      status: undefined,
      title: boundary.title,
      rootTitle: boundary.title,
      detail: cause?.message || boundary.unexpectedDetail,
      rootDetail: cause?.message || boundary.unexpectedDetail,
      stack: cause?.stack,
    };
  }
  const { status, statusText, data } = input.response;
  const msg = copy.common.messages;
  const statuses: Record<number, string> = {
    400: msg.invalidRequest,
    401: msg.unauthorized,
    403: msg.forbidden,
    404: boundary.notFoundTitle,
    405: msg.methodNotAllowed,
    429: msg.tooManyRequests,
  };
  const title =
    statuses[status] ??
    (status >= 500 ? copy.errors.operationFailed : copy.notFound.title);
  const fallback =
    status === 404
      ? copy.notFound.pageNotFoundDetail
      : (statuses[status] ?? copy.errors.generic);
  const detail = resolveRouteErrorMessage(data, copy, fallback);
  return {
    status,
    title,
    rootTitle: [401, 403, 404].includes(status) ? title : boundary.title,
    detail,
    rootDetail:
      status in statuses && status !== 404
        ? detail
        : status === 404
          ? copy.notFound.pageNotFoundDetail
          : statusText || boundary.unexpectedDetail,
    stack: undefined,
  };
}
