import { Check, CheckCheck, Clock, Send } from "lucide-react";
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
  const statusConfig = {
    sending: {
      icon: Clock,
      label: "Sending",
      color: "text-muted-foreground",
    },
    sent: {
      icon: Check,
      label: "Sent",
      color: "text-muted-foreground",
    },
    delivered: {
      icon: CheckCheck,
      label: "Delivered",
      color: "text-muted-foreground",
    },
    read: {
      icon: CheckCheck,
      label: "Read",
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
      <span className="sr-only">Message {config.label.toLowerCase()}</span>
    </div>
  );
}
