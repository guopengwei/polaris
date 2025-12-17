import { Check, CheckCheck, Clock } from "lucide-react";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface MessageStatusProps {
  status: "sending" | "sent" | "delivered" | "read";
  className?: string;
  showLabel?: boolean;
}

export function MessageStatus({
  status,
  className,
  showLabel = false,
}: MessageStatusProps) {
  const t = useTranslations().dashboard.messages;

  const statusConfig = {
    sending: {
      icon: Clock,
      label: t.statusLabels.sending,
      color: "text-muted-foreground",
    },
    sent: {
      icon: Check,
      label: t.statusLabels.sent,
      color: "text-muted-foreground",
    },
    delivered: {
      icon: CheckCheck,
      label: t.statusLabels.delivered,
      color: "text-muted-foreground",
    },
    read: {
      icon: CheckCheck,
      label: t.statusLabels.read,
      color: "text-blue-600 dark:text-blue-400",
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Icon className={cn("size-3", config.color)} aria-hidden="true" />
      {showLabel && (
        <span className={cn("text-xs", config.color)}>{config.label}</span>
      )}
      <span className="sr-only">
        {t.statusAriaTemplate.replace("{status}", config.label)}
      </span>
    </div>
  );
}
