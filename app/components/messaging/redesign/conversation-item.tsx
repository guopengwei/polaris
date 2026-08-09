import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import type { MessageThreadWithParticipants } from "~/lib/services/messaging.server";
import { cn, getAvatarUrl } from "~/lib/utils";

interface ConversationItemProps {
  thread: MessageThreadWithParticipants;
  isActive: boolean;
  userRole: "patient" | "caregiver";
  onClick: () => void;
}

export function ConversationItem({
  thread,
  isActive,
  userRole,
  onClick,
}: ConversationItemProps) {
  const t = useTranslations().dashboard.messages;
  const formatRelativeTime = useRelativeTimeFormatter();
  const otherUser = userRole === "patient" ? thread.caregiver : thread.patient;
  const { avatarUrl } = getAvatarUrl(otherUser.image, otherUser.name);
  const unreadCount =
    userRole === "patient"
      ? thread.unreadCountPatient
      : thread.unreadCountCaregiver;

  const lastMessageTime = thread.lastMessageAt
    ? formatRelativeTime(new Date(thread.lastMessageAt).toISOString())
    : "";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-[44px] w-full items-start gap-3 rounded-lg p-3.5 text-left transition-colors md:p-3",
        isActive ? "bg-accent text-accent-foreground" : "hover:bg-muted/50",
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="size-10 border">
          <AvatarImage
            src={avatarUrl ?? undefined}
            alt={otherUser.name}
            referrerPolicy="no-referrer"
          />
          <AvatarFallback>
            {otherUser.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        {unreadCount > 0 && (
          <span className="-right-1 -top-1 absolute flex size-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex size-3 rounded-full bg-primary" />
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate font-medium text-sm leading-none",
              unreadCount > 0 && "font-bold",
            )}
          >
            {otherUser.name}
          </span>
          {lastMessageTime && (
            <span className="shrink-0 text-[10px] text-muted-foreground">
              {lastMessageTime}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-xs",
              unreadCount > 0
                ? "font-medium text-foreground"
                : "text-muted-foreground",
            )}
          >
            {thread.lastMessagePreview || t.threadItem.noMessages}
          </span>
          {unreadCount > 0 && (
            <Badge
              variant="default"
              className="h-5 min-w-5 justify-center px-1 text-[10px]"
            >
              {unreadCount}
            </Badge>
          )}
        </div>
      </div>
    </button>
  );
}
