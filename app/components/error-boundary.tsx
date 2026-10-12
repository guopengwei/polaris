import { MehIcon } from "lucide-react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { useOptionalTranslations } from "~/lib/i18n/context";
import { rootFallbackCopy } from "~/lib/i18n/root-fallback-copy";
import { buttonVariants } from "./ui/button";

function DevErrorDisplay({
  message,
  detail,
  stack,
}: {
  message: string;
  detail: string;
  stack?: string;
}) {
  return (
    <main id="app-main-content" tabIndex={-1} className="space-y-4 p-4 sm:p-8">
      <div className="space-y-1">
        <h1 className="font-semibold text-lg">{message}</h1>
        <p className="break-words text-base text-muted-foreground">{detail}</p>
      </div>
      {stack && (
        <pre className="max-h-96 w-full overflow-x-auto overflow-y-auto rounded-lg bg-destructive/5 p-4 text-destructive text-sm">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}

export function ErrorDisplay({
  message,
  detail,
  title,
  actionLabel,
  actionTo = "/",
}: {
  message: string;
  detail: string;
  title?: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  const translations = useOptionalTranslations() ?? rootFallbackCopy;
  const resolvedActionLabel =
    actionLabel ?? translations.common.actions.backToHome;
  return (
    <main
      id="app-main-content"
      tabIndex={-1}
      className="flex min-h-svh items-center justify-center p-6"
    >
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="rounded-full bg-muted p-3">
          <MehIcon className="size-6" />
        </div>

        <div className="space-y-1">
          <h1 className="font-semibold text-lg">{title || message}</h1>
          <p className="text-base text-muted-foreground">{detail}</p>
        </div>

        <Link to={actionTo} className={buttonVariants()}>
          {resolvedActionLabel}
        </Link>
      </div>
    </main>
  );
}

type RouteErrorPayload = {
  error?: unknown;
  errorCode?: unknown;
  message?: unknown;
};

function resolveRouteErrorDetail(payload: unknown, fallback: string): string {
  if (typeof payload === "string" && payload.length > 0) {
    return payload;
  }

  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const routePayload = payload as RouteErrorPayload;
  if (typeof routePayload.message === "string" && routePayload.message) {
    return routePayload.message;
  }
  if (typeof routePayload.error === "string" && routePayload.error) {
    return routePayload.error;
  }
  if (
    typeof routePayload.errorCode === "string" &&
    routePayload.errorCode.length > 0
  ) {
    return fallback;
  }

  return fallback;
}

export function GeneralErrorBoundary() {
  const error = useRouteError();
  const translations = useOptionalTranslations() ?? rootFallbackCopy;
  const boundaryT = translations.errors.boundary;
  const isDev = import.meta.env.DEV;
  let message = boundaryT.title;
  let details = boundaryT.unexpectedDetail;
  let stack: string | undefined;
  let actionLabel: string | undefined;
  let actionTo = "/";

  if (isRouteErrorResponse(error)) {
    if (error.status === 401) {
      message = translations.common.messages.unauthorized;
      details = resolveRouteErrorDetail(
        error.data,
        translations.common.messages.unauthorized,
      );
      actionLabel = translations.common.actions.signIn;
      actionTo = "/auth/sign-in";
    } else if (error.status === 403) {
      message = translations.common.messages.forbidden;
      details = resolveRouteErrorDetail(
        error.data,
        translations.common.messages.forbidden,
      );
    } else if (error.status === 404) {
      message = boundaryT.notFoundTitle;
      details = translations.notFound.pageNotFoundDetail;
    } else {
      details = error.statusText || details;
    }
  } else if (isDev && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  if (isDev && stack) {
    return <DevErrorDisplay message={message} detail={details} stack={stack} />;
  }

  return (
    <ErrorDisplay
      message={message}
      detail={details}
      actionLabel={actionLabel}
      actionTo={actionTo}
    />
  );
}
