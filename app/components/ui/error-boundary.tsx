import { AlertTriangleIcon, HomeIcon, RefreshCwIcon } from "lucide-react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { useTranslations } from "~/lib/i18n/context";
import { Button } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";

type RouteErrorPayload = {
  error?: unknown;
  errorCode?: unknown;
  message?: unknown;
};

function getRouteErrorTitle(
  status: number,
  translations: ReturnType<typeof useTranslations>,
) {
  const { common, errors, notFound } = translations;

  switch (status) {
    case 400:
      return `${status} ${common.messages.invalidRequest}`;
    case 401:
      return `${status} ${common.messages.unauthorized}`;
    case 403:
      return `${status} ${common.messages.forbidden}`;
    case 404:
      return `${status} ${errors.boundary.notFoundTitle}`;
    case 405:
      return `${status} ${common.messages.methodNotAllowed}`;
    case 429:
      return `${status} ${common.messages.tooManyRequests}`;
    default:
      if (status >= 500) {
        return `${status} ${errors.operationFailed}`;
      }
      return `${status} ${notFound.title}`;
  }
}

function resolveErrorCodeMessage(
  code: string,
  translations: ReturnType<typeof useTranslations>,
) {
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
  translations: ReturnType<typeof useTranslations>,
) {
  if (typeof payload === "string") {
    return resolveErrorCodeMessage(payload, translations) ?? payload;
  }

  if (!payload || typeof payload !== "object") {
    return translations.errors.generic;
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
      resolveErrorCodeMessage(routePayload.errorCode, translations) ??
      translations.errors.generic
    );
  }

  return translations.errors.generic;
}

export function RouteErrorBoundary() {
  const error = useRouteError();
  const translations = useTranslations();
  const { common } = translations;
  const boundaryT = translations.errors.boundary;

  if (isRouteErrorResponse(error)) {
    const errorMessage = resolveRouteErrorMessage(error.data, translations);

    return (
      <div className="flex min-h-[400px] items-center justify-center p-6">
        <Card className="max-w-md">
          <CardHeader>
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-destructive/10 p-4">
                <AlertTriangleIcon
                  className="size-8 text-destructive"
                  aria-hidden="true"
                />
              </div>
            </div>
            <CardTitle className="text-center text-2xl">
              {getRouteErrorTitle(error.status, translations)}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-muted-foreground text-sm">
              {errorMessage}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
                className="gap-2"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                {common.actions.reloadPage}
              </Button>
              <Button asChild className="gap-2">
                <a href="/dashboard">
                  <HomeIcon className="size-4" aria-hidden="true" />
                  {common.actions.goHome}
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const errorMessage =
    error instanceof Error ? error.message : translations.errors.unexpected;

  return (
    <div className="flex min-h-[400px] items-center justify-center p-6">
      <Card className="max-w-md">
        <CardHeader>
          <div className="mb-4 flex justify-center">
            <div className="rounded-full bg-destructive/10 p-4">
              <AlertTriangleIcon
                className="size-8 text-destructive"
                aria-hidden="true"
              />
            </div>
          </div>
          <CardTitle className="text-center text-2xl">
            {boundaryT.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-muted-foreground text-sm">
            {errorMessage}
          </p>
          {process.env.NODE_ENV === "development" &&
            error instanceof Error &&
            error.stack && (
              <details className="rounded-lg bg-muted p-4 text-xs">
                <summary className="cursor-pointer font-medium">
                  {boundaryT.stackTrace}
                </summary>
                <pre className="mt-2 overflow-auto whitespace-pre-wrap text-xs">
                  {error.stack}
                </pre>
              </details>
            )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              variant="outline"
              onClick={() => window.location.reload()}
              className="gap-2"
            >
              <RefreshCwIcon className="size-4" aria-hidden="true" />
              {common.actions.reloadPage}
            </Button>
            <Button asChild className="gap-2">
              <a href="/dashboard">
                <HomeIcon className="size-4" aria-hidden="true" />
                {common.actions.goHome}
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
