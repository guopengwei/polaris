import type { FC, SVGProps } from "react";

import type { AllowedProvider } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { ConnectionAction } from "./connection-action";

export function ConnectionItem({
  connection,
}: {
  connection: {
    provider: AllowedProvider;
    displayName: string;
    icon: FC<SVGProps<SVGSVGElement>>;
    accountId: string | null;
    isConnected: boolean;
    createdAt: string | null;
  };
}) {
  const t = useTranslations().dashboard.settings.pages.connections.status;
  return (
    <div className="flex min-h-16 flex-col gap-2 px-4 py-3 transition-colors duration-200 hover:bg-accent/60 sm:px-5">
      <div className="flex items-center gap-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border/60 bg-muted">
          <connection.icon className="size-5" />
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="font-medium text-sm leading-tight">
            {connection.displayName}
          </p>
          <p className="text-muted-foreground text-xs">
            {connection.isConnected && connection.createdAt
              ? t.connectedOnTemplate.replace("{date}", connection.createdAt)
              : t.notConnected}
          </p>
        </div>
        <div className="ms-auto">
          <ConnectionAction
            provider={connection.provider}
            accountId={connection.accountId}
            isConnected={connection.isConnected}
          />
        </div>
      </div>
    </div>
  );
}
