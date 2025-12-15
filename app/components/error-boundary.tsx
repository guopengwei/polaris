import { MehIcon } from "lucide-react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { useTranslations } from "~/lib/i18n/context";
import { buttonVariants } from "./ui/button";

const DEFAULT_ERROR_MESSAGES = {
  error: "Something went wrong",
  unexpected: "An unexpected error occurred. Please try again.",
  notFound404: "Page not found.",
};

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
    <main className="space-y-4 p-4 sm:p-8">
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
}: {
  message: string;
  detail: string;
  title?: string;
}) {
  const translations = useTranslations();
  return (
    <main className="flex h-screen items-center justify-center p-6">
      <div className="mx-auto flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="rounded-full bg-muted p-3">
          <MehIcon className="size-6" />
        </div>

        <div className="space-y-1">
          <h1 className="font-semibold text-lg">{title || message}</h1>
          <p className="text-base text-muted-foreground">{detail}</p>
        </div>

        <Link to="/" className={buttonVariants()}>
          {translations.common.actions.backToHome}
        </Link>
      </div>
    </main>
  );
}

export function GeneralErrorBoundary() {
  const error = useRouteError();
  const translations = useTranslations();
  const errors = {
    error: translations?.errors?.error ?? DEFAULT_ERROR_MESSAGES.error,
    unexpected:
      translations?.errors?.unexpected ?? DEFAULT_ERROR_MESSAGES.unexpected,
    notFound404:
      translations?.errors?.notFound404 ?? DEFAULT_ERROR_MESSAGES.notFound404,
  };
  const isDev = import.meta.env.DEV;
  let message = errors.error;
  let details = errors.unexpected;
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? errors.notFound404 : errors.error;
    details =
      error.status === 404
        ? translations.notFound.pageNotFoundDetail
        : error.statusText || details;
  } else if (isDev && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  if (isDev && stack) {
    return <DevErrorDisplay message={message} detail={details} stack={stack} />;
  }

  return <ErrorDisplay message={message} detail={details} />;
}
