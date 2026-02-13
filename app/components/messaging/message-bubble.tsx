import { MoreHorizontalIcon } from "lucide-react";
import { MessageStatus } from "~/components/shared/message-status";
import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import type { Message } from "~/lib/services/messaging.server";
import { cn } from "~/lib/utils";
import { MessageActionsMenu } from "./message-actions-menu";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  userRole: "patient" | "caregiver";
  isOptimistic?: boolean;
  isGrouped?: boolean;
  showTimestamp?: boolean;
}

export function MessageBubble({
  message,
  isOwn,
  userRole,
  isOptimistic = false,
  isGrouped = false,
  showTimestamp = true,
}: MessageBubbleProps) {
  const formatRelativeTime = useRelativeTimeFormatter();
  const t = useTranslations().dashboard.messages;

  let messageStatus: "sending" | "sent" | "delivered" | "read" = "sent";
  if (isOptimistic) {
    messageStatus = "sending";
  } else if (isOwn) {
    const isReadByOther =
      userRole === "patient" ? message.readByCaregiver : message.readByPatient;
    messageStatus = isReadByOther ? "read" : "delivered";
  }

  return (
    <div
      className={cn(
        "group flex",
        isOwn ? "justify-end" : "justify-start",
        isOptimistic && "opacity-70",
        isGrouped ? "mt-0.5" : "mt-3",
      )}
    >
      <div className="relative flex max-w-[70%] items-start gap-1 sm:max-w-[60%]">
        <div
          className={cn(
            "rounded-lg p-3 transition-all",
            isOwn
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-muted",
            isGrouped && isOwn && "rounded-tr-md",
            isGrouped && !isOwn && "rounded-tl-md",
          )}
        >
          <Markdown
            className={cn(
              "[&>*]:overflow-wrap-anywhere text-sm",
              isOwn ? "text-primary-foreground" : "text-foreground",
            )}
          >
            {message.content}
          </Markdown>
          {showTimestamp && (
            <div
              className={cn(
                "mt-2 flex items-center gap-2 text-xs",
                isOwn ? "text-primary-foreground/70" : "text-muted-foreground",
              )}
            >
              <time dateTime={message.createdAt.toISOString()}>
                {formatRelativeTime(message.createdAt.toISOString())}
              </time>
              {isOwn && <MessageStatus status={messageStatus} />}
            </div>
          )}
        </div>

        {!isOptimistic && (
          <div className="hidden shrink-0 self-center group-hover:block">
            <MessageActionsMenu
              messageId={message.id}
              content={message.content}
              isOwn={isOwn}
            >
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={t.actions.messageActions}
              >
                <MoreHorizontalIcon className="size-4" />
              </Button>
            </MessageActionsMenu>
          </div>
        )}
      </div>
    </div>
  );
}
