import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import type { MessageThreadWithParticipants } from "~/lib/services/messaging.server";
import { cn } from "~/lib/utils";

function toIsoString(value: Date | string) {
  return value instanceof Date ? value.toISOString() : value;
}

interface ThreadListItemProps {
  thread: MessageThreadWithParticipants;
  isActive: boolean;
  userRole: "patient" | "caregiver";
  onClick: () => void;
}

export function ThreadListItem({
  thread,
  isActive,
  userRole,
  onClick,
}: ThreadListItemProps) {
  const t = useTranslations().dashboard.messages;
  const formatRelativeTime = useRelativeTimeFormatter();
  const archiveFetcher = useFetcher();
  const otherUser = userRole === "patient" ? thread.caregiver : thread.patient;
  const unreadCount =
    userRole === "patient"
      ? thread.unreadCountPatient
      : thread.unreadCountCaregiver;

  const isArchived =
    userRole === "patient"
      ? thread.archivedByPatient
      : thread.archivedByCaregiver;

  const handleArchive = (e: React.MouseEvent) => {
    e.stopPropagation();
    archiveFetcher.submit(
      {
        action: "archive",
        threadId: thread.id,
        archived: String(!isArchived),
      },
      { method: "post" },
    );
    toast.success(isArchived ? t.toasts.unarchived : t.toasts.archived);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group w-full rounded-lg border p-3 text-left transition-colors",
        isActive
          ? "border-primary bg-primary/10"
          : "border-border/60 bg-muted/20 hover:bg-muted/40",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">{otherUser.name}</p>
          {thread.lastMessagePreview ? (
            <p className="mt-1 line-clamp-2 text-muted-foreground text-xs">
              {thread.lastMessagePreview}
            </p>
          ) : (
            <p className="mt-1 text-muted-foreground text-xs italic">
              {t.threadItem.noMessages}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="hidden size-7 group-hover:flex"
            onClick={handleArchive}
            aria-label={isArchived ? t.archive.unarchive : t.archive.button}
          >
            {isArchived ? (
              <ArchiveRestoreIcon className="size-3.5" />
            ) : (
              <ArchiveIcon className="size-3.5" />
            )}
          </Button>
          {unreadCount > 0 && <Badge variant="default">{unreadCount}</Badge>}
        </div>
      </div>
      {thread.lastMessageAt && (
        <p className="mt-2 text-muted-foreground text-xs">
          {formatRelativeTime(toIsoString(thread.lastMessageAt))}
        </p>
      )}
    </button>
  );
}
