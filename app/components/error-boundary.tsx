import { MehIcon } from "lucide-react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { presentRouteError } from "~/lib/errors/route-error-presentation";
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

export function GeneralErrorBoundary() {
  const error = useRouteError();
  const translations = useOptionalTranslations() ?? rootFallbackCopy;
  const view = presentRouteError(
    isRouteErrorResponse(error) ? { response: error } : { cause: error },
    translations,
    import.meta.env.DEV,
  );
  if (view.stack)
    return (
      <DevErrorDisplay
        message={view.rootTitle}
        detail={view.rootDetail}
        stack={view.stack}
      />
    );
  const signIn = view.status === 401;
  return (
    <ErrorDisplay
      message={view.rootTitle}
      detail={view.rootDetail}
      actionLabel={signIn ? translations.common.actions.signIn : undefined}
      actionTo={signIn ? "/auth/sign-in" : "/"}
    />
  );
}
