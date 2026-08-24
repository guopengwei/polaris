import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { authClient } from "~/lib/auth/auth.client";
import type { AllowedProvider } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { LoadingButton } from "../forms";

export function ConnectionAction({
  provider,
  accountId,
  isConnected,
}: {
  provider: AllowedProvider;
  accountId: string | null;
  isConnected: boolean;
}) {
  const t = useTranslations().dashboard.settings.pages.connections;
  const navigate = useNavigate();
  const [isConnecting, setIsConnecting] = useState(false);
  const variant = isConnected ? "secondary" : "outline";
  const label = isConnected ? t.actions.disconnect : t.actions.connect;
  const loadingText = isConnected
    ? t.actions.disconnecting
    : t.actions.connecting;

  const handleLinkSocial = async () => {
    setIsConnecting(true);
    const { error } = await authClient.linkSocial({
      provider,
      callbackURL: "/settings/connections",
    });
    if (error) {
      toast.error(error.message || t.toasts.connectFailed);
      setIsConnecting(false);
    }
  };

  const handleUnlinkSocial = async () => {
    if (!accountId) return;

    setIsConnecting(true);
    const { error } = await authClient.unlinkAccount({
      accountId,
    });
    if (error) {
      toast.error(error.message || t.toasts.disconnectFailed);
    }
    setIsConnecting(false);
    navigate(".");
  };

  return (
    <LoadingButton
      size="sm"
      variant={variant}
      className="min-h-10 px-4"
      buttonText={label}
      loadingText={loadingText}
      isPending={isConnecting}
      onClick={isConnected ? handleUnlinkSocial : handleLinkSocial}
    />
  );
}
