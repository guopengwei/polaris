import { AlertTriangleIcon, HomeIcon, RefreshCwIcon } from "lucide-react";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { Button } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";

export function RouteErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <div className="flex min-h-[400px] items-center justify-center p-6">
        <Card className="max-w-md">
          <CardHeader>
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-destructive/10 p-4">
                <AlertTriangleIcon className="size-8 text-destructive" aria-hidden="true" />
              </div>
            </div>
            <CardTitle className="text-center text-2xl">
              {error.status} {error.statusText}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error.data && (
              <p className="text-center text-muted-foreground text-sm">
                {typeof error.data === "string" ? error.data : "An error occurred"}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
                className="gap-2"
              >
                <RefreshCwIcon className="size-4" aria-hidden="true" />
                Reload Page
              </Button>
              <Button asChild className="gap-2">
                <a href="/dashboard">
                  <HomeIcon className="size-4" aria-hidden="true" />
                  Go Home
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";

  return (
    <div className="flex min-h-[400px] items-center justify-center p-6">
      <Card className="max-w-md">
        <CardHeader>
          <div className="mb-4 flex justify-center">
            <div className="rounded-full bg-destructive/10 p-4">
              <AlertTriangleIcon className="size-8 text-destructive" aria-hidden="true" />
            </div>
          </div>
          <CardTitle className="text-center text-2xl">
            Oops! Something went wrong
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-muted-foreground text-sm">
            {errorMessage}
          </p>
          {process.env.NODE_ENV === "development" && error instanceof Error && error.stack && (
            <details className="rounded-lg bg-muted p-4 text-xs">
              <summary className="cursor-pointer font-medium">Stack trace</summary>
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
              Reload Page
            </Button>
            <Button asChild className="gap-2">
              <a href="/dashboard">
                <HomeIcon className="size-4" aria-hidden="true" />
                Go Home
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
