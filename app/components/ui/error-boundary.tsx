import { AlertTriangleIcon, HomeIcon, RefreshCwIcon } from "lucide-react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { useOptionalTranslations } from "~/lib/i18n/context";
import { rootFallbackCopy } from "~/lib/i18n/root-fallback-copy";
import { presentRouteError } from "~/lib/errors/route-error-presentation";
import { buttonVariants } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";

export function RouteErrorBoundary() {
  const error = useRouteError();
  const translations = useOptionalTranslations() ?? rootFallbackCopy;
  const { common } = translations;
  const boundaryT = translations.errors.boundary;
  const view = presentRouteError(
    isRouteErrorResponse(error) ? { response: error } : { cause: error },
    translations,
    import.meta.env.DEV,
  );
  const signIn = view.status === 401;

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
            {view.status ? view.status + " " + view.title : view.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-muted-foreground text-sm">
            {view.detail}
          </p>
          {view.stack && (
            <details className="rounded-lg bg-muted p-4 text-xs">
              <summary className="cursor-pointer font-medium">
                {boundaryT.stackTrace}
              </summary>
              <pre className="mt-2 overflow-auto whitespace-pre-wrap text-xs">
                {view.stack}
              </pre>
            </details>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={buttonVariants({
                variant: "outline",
                className: "gap-2",
              })}
            >
              <RefreshCwIcon className="size-4" aria-hidden="true" />
              {common.actions.reloadPage}
            </button>
            <a
              className={buttonVariants({ className: "gap-2" })}
              href={signIn ? "/auth/sign-in" : "/dashboard"}
            >
              <HomeIcon className="size-4" aria-hidden="true" />
              {signIn ? common.actions.signIn : common.actions.goHome}
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
