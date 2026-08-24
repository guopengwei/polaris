import { data } from "react-router";

import { ConnectionItem } from "~/components/settings/connection-item";
import { SettingsLayout } from "~/components/settings/settings-layout";
import { serverAuth } from "~/lib/auth/auth.server";
import { AppInfo, SOCIAL_PROVIDER_CONFIGS } from "~/lib/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { formatDate } from "~/lib/utils";
import type { Route } from "./+types/connections";

export const meta: Route.MetaFunction = ({ matches }) => {
  const title =
    getMetaDictionary(matches).dashboard.settings.pages.connections.title;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

export async function loader({ request }: Route.LoaderArgs) {
  const accounts = await serverAuth.api.listUserAccounts({
    headers: request.headers,
  });
  return data({ accounts });
}

export default function ConnectionsRoute({
  loaderData: { accounts },
}: Route.ComponentProps) {
  const { language } = useI18n();
  const t = useTranslations().dashboard.settings.pages.connections;
  const connections = SOCIAL_PROVIDER_CONFIGS.map((config) => {
    const account = accounts.find((acc) => acc.providerId === config.id);
    return {
      provider: config.id,
      displayName: config.name,
      icon: config.icon,
      accountId: account?.id ?? null,
      isConnected: !!account,
      createdAt: account?.createdAt
        ? formatDate(account.createdAt, "MMM d, yyyy hh:mm a", language)
        : null,
    };
  });

  return (
    <SettingsLayout title={t.title} description={t.description}>
      <div className="px-4 py-6 sm:px-6">
        <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/60 bg-background shadow-sm">
          {connections.map((connection) => (
            <ConnectionItem key={connection.provider} connection={connection} />
          ))}
        </div>
      </div>
    </SettingsLayout>
  );
}
