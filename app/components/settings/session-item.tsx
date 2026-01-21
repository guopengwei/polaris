import { MonitorIcon, SmartphoneIcon } from "lucide-react";

import type { authClient } from "~/lib/auth/auth.client";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { formatDate, parseUserAgent } from "~/lib/utils";

export function SessionItem({
  session,
  currentSessionToken,
}: {
  session: typeof authClient.$Infer.Session.session;
  currentSessionToken: string;
}) {
  const { language } = useI18n();
  const { dashboard } = useTranslations();
  const t = dashboard.settings.pages.sessions;
  const { system, browser, isMobile } = parseUserAgent(session.userAgent || "");
  const systemLabel = system === "Unknown" ? t.labels.unknownSystem : system;
  const browserLabel =
    browser === "Unknown" ? t.labels.unknownBrowser : browser;
  const isCurrentSession = session.token === currentSessionToken;
  const ipAddress = session.ipAddress ?? t.labels.unknownIp;
  const lastActive = formatTranslation(t.labels.lastActive, {
    timestamp: formatDate(session.createdAt, "MMM d, yyyy hh:mm a", language),
  });

  return (
    <div className="flex w-full items-center justify-between gap-4 px-4 py-3">
      <div className="flex-shrink-0">
        {isMobile ? (
          <SmartphoneIcon className="size-4 text-muted-foreground" />
        ) : (
          <MonitorIcon className="size-4 text-muted-foreground" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="font-mono">
            {systemLabel}
            <small className="mx-1 text-muted-foreground">•</small>
            {browserLabel}
          </span>
          {isCurrentSession && (
            <span className="flex h-3 flex-shrink-0 items-center gap-1 rounded-md border border-primary px-0.5 text-primary text-xs sm:h-auto sm:px-1.5">
              <span className="size-1.5 rounded-full bg-primary" />
              <span className="hidden sm:inline">{t.labels.currentDevice}</span>
            </span>
          )}
        </div>

        <div className="space-x-2 text-muted-foreground text-xs">
          <span>
            {formatTranslation(t.labels.ipAddress, { address: ipAddress })}
          </span>
          <span>{lastActive}</span>
        </div>
      </div>
    </div>
  );
}
