import { SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useTranslations } from "~/lib/i18n/context";
import type { MessageThreadWithParticipants } from "~/lib/services/messaging.server";
import { cn } from "~/lib/utils";
import { ThreadListItem } from "./thread-list-item";

interface ThreadListPanelProps {
  threads: MessageThreadWithParticipants[];
  currentThreadId?: string;
  userRole: "patient" | "caregiver";
  showArchived: boolean;
  onToggleArchived: (show: boolean) => void;
  onSelectThread: (threadId: string) => void;
  hidden?: boolean;
}

export function ThreadListPanel({
  threads,
  currentThreadId,
  userRole,
  showArchived,
  onToggleArchived,
  onSelectThread,
  hidden = false,
}: ThreadListPanelProps) {
  const t = useTranslations().dashboard.messages;
  const [search, setSearch] = useState("");

  const filteredThreads = useMemo(() => {
    if (!search.trim()) return threads;
    const query = search.toLowerCase();
    return threads.filter((thread) => {
      const otherUser =
        userRole === "patient" ? thread.caregiver : thread.patient;
      return (
        otherUser.name.toLowerCase().includes(query) ||
        (thread.lastMessagePreview?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [threads, search, userRole]);

  return (
    <Card
      className={cn(
        "flex min-h-0 flex-col border-border/70 bg-background",
        hidden && "hidden lg:flex",
      )}
    >
      <CardHeader className="space-y-3">
        <CardTitle className="text-base">{t.threadsTitle}</CardTitle>
        <div className="relative">
          <SearchIcon className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder={t.search.placeholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => onToggleArchived(e.target.checked)}
            className="rounded border-border"
          />
          {t.archive.showArchived}
        </Label>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {filteredThreads.map((thread) => (
          <ThreadListItem
            key={thread.id}
            thread={thread}
            isActive={currentThreadId === thread.id}
            userRole={userRole}
            onClick={() => onSelectThread(thread.id)}
          />
        ))}
      </CardContent>
    </Card>
  );
}
