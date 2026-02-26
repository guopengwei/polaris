import { Suspense } from "react";
import { Await, data, useNavigate } from "react-router";

import { SignOutOfOtherSessions } from "~/components/settings/session-action";
import { SessionItem } from "~/components/settings/session-item";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { useAuthUser } from "~/hooks/use-auth-user";
import { authClient } from "~/lib/auth/auth.client";
import { serverAuth } from "~/lib/auth/auth.server";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import type { Route } from "./+types/sessions";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title =
    getMetaDictionary(matches).dashboard.settings.pages.sessions.title;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const listSessions = serverAuth.api.listSessions({
    headers: request.headers,
  });
  return data({ listSessions });
}

export async function clientAction(_: Route.ClientActionArgs) {
  const { error } = await authClient.revokeOtherSessions();

  if (error) {
    return {
      status: "error",
      message: error.message,
    };
  }

  return { status: "success" };
}

export default function SessionsRoute({ loaderData }: Route.ComponentProps) {
  const { session } = useAuthUser();
  const navigate = useNavigate();
  const t = useTranslations().dashboard.settings.pages.sessions;

  return (
    <SettingsLayout title={t.title} description={t.description}>
      <div className="px-4 py-6 sm:px-6">
        <Suspense
          fallback={
            <div className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-background/70 shadow-sm">
              <div className="flex flex-col gap-2 px-4 py-3">
                <Skeleton className="h-4 w-6/12" />
                <Skeleton className="h-4 w-8/12" />
              </div>
              <div className="flex flex-col gap-2 px-4 py-3">
                <Skeleton className="h-4 w-8/12" />
                <Skeleton className="h-4 w-10/12" />
              </div>
            </div>
          }
        >
          <Await
            resolve={loaderData.listSessions}
            errorElement={
              <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-background/70 px-4 py-3 shadow-sm">
                <p>{t.errorLoading}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-10 px-4"
                  onClick={() => {
                    navigate(".");
                  }}
                >
                  {t.refresh}
                </Button>
              </div>
            }
          >
            {(resolvedSessions) => (
              <div className="space-y-4">
                <div className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-background/70 shadow-sm">
                  {resolvedSessions.length === 0 ? (
                    <div className="px-4 py-3">{t.empty}</div>
                  ) : (
                    resolvedSessions.map((item) => (
                      <SessionItem
                        key={item.token}
                        session={item}
                        currentSessionToken={session.token}
                      />
                    ))
                  )}
                </div>
                {resolvedSessions.length > 1 && <SignOutOfOtherSessions />}
              </div>
            )}
          </Await>
        </Suspense>
      </div>
    </SettingsLayout>
  );
}
