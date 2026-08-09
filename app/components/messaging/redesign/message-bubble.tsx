import { CheckCheckIcon, CheckIcon, MoreHorizontalIcon } from "lucide-react";
import { memo } from "react";
import { Button } from "~/components/ui/button";
import { Markdown } from "~/components/ui/markdown";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import type { Message } from "~/lib/services/messaging.server";
import { cn } from "~/lib/utils";
import { MessageActionsMenu } from "../message-actions-menu";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  userRole: "patient" | "caregiver";
  isOptimistic?: boolean;
  isGrouped?: boolean; // If true, this message is close to the previous one
  isLastInGroup?: boolean; // If true, this is the last in the group (show tail)
  showTimestamp?: boolean;
}

function MessageBubbleComponent({
  message,
  isOwn,
  userRole,
  isOptimistic = false,
  isGrouped = false,
  isLastInGroup = true,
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
        "group flex w-full flex-col",
        isOwn ? "items-end" : "items-start",
        isGrouped ? "mt-0.5" : "mt-4",
      )}
    >
      <div
        className={cn(
          "flex max-w-[85%] items-end gap-2 sm:max-w-[75%] lg:max-w-[65%]",
          isOwn ? "flex-row-reverse" : "flex-row",
        )}
      >
        <div className="group/bubble relative">
          <div
            className={cn(
              "px-4 py-2 text-sm shadow-sm transition",
              isOwn
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground",

              // Rounding logic
              "rounded-2xl",
              isOwn && isLastInGroup && "rounded-br-sm", // Tail for own
              !isOwn && isLastInGroup && "rounded-bl-sm", // Tail for other

              isOptimistic && "opacity-70",
            )}
          >
            <Markdown
              className={cn(
                "[&>*]:overflow-wrap-anywhere prose-sm dark:prose-invert max-w-none leading-relaxed",
                isOwn
                  ? "prose-a:text-primary-foreground/90 prose-p:text-primary-foreground text-primary-foreground"
                  : "text-foreground",
              )}
            >
              {message.content}
            </Markdown>
          </div>

          {/* Action Menu Trigger (Visible on Hover) */}
          {!isOptimistic && (
            <div
              className={cn(
                "-translate-y-1/2 absolute top-1/2 opacity-100 transition-opacity md:opacity-0 md:group-hover/bubble:opacity-100",
                isOwn ? "-left-12" : "-right-12",
              )}
            >
              <MessageActionsMenu
                messageId={message.id}
                content={message.content}
                isOwn={isOwn}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 rounded-full hover:bg-muted/50"
                  aria-label={t.actions.messageActions}
                >
                  <MoreHorizontalIcon
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>
              </MessageActionsMenu>
            </div>
          )}
        </div>
      </div>

      {/* Metadata / Timestamp */}
      {(showTimestamp || (isOwn && isLastInGroup)) && (
        <div
          className={cn(
            "mt-1 flex items-center gap-1 text-[10px] text-muted-foreground",
            isOwn ? "justify-end" : "ml-1 justify-start",
          )}
        >
          <time dateTime={message.createdAt.toISOString()}>
            {formatRelativeTime(message.createdAt.toISOString())}
          </time>
          {isOwn && isLastInGroup && (
            <span className="ml-1">
              <span className="sr-only">
                {t.statusAriaTemplate.replace(
                  "{status}",
                  t.statusLabels[messageStatus],
                )}
              </span>
              {messageStatus === "read" && (
                <CheckCheckIcon
                  className="size-3 text-primary"
                  aria-hidden="true"
                />
              )}
              {messageStatus === "delivered" && (
                <CheckCheckIcon
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              {messageStatus === "sent" && (
                <CheckIcon
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              {messageStatus === "sending" && (
                <span
                  className="size-2 animate-pulse rounded-full bg-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export const MessageBubble = memo(
  MessageBubbleComponent,
  (prevProps, nextProps) =>
    prevProps.isOwn === nextProps.isOwn &&
    prevProps.userRole === nextProps.userRole &&
    prevProps.isOptimistic === nextProps.isOptimistic &&
    prevProps.isGrouped === nextProps.isGrouped &&
    prevProps.isLastInGroup === nextProps.isLastInGroup &&
    prevProps.showTimestamp === nextProps.showTimestamp &&
    prevProps.message.id === nextProps.message.id &&
    prevProps.message.content === nextProps.message.content &&
    prevProps.message.readByPatient === nextProps.message.readByPatient &&
    prevProps.message.readByCaregiver === nextProps.message.readByCaregiver &&
    prevProps.message.createdAt.getTime() ===
      nextProps.message.createdAt.getTime(),
);
