import { MessageSquareIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "~/components/ui/input";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useTranslations } from "~/lib/i18n/context";
import type { MessageThreadWithParticipants } from "~/lib/services/messaging.server";
import { ConversationItem } from "./conversation-item";

interface ConversationSidebarProps {
  threads: MessageThreadWithParticipants[];
  selectedThreadId?: string;
  userRole: "patient" | "caregiver";
  showArchived: boolean;
  onToggleArchived: (show: boolean) => void;
  onSelectThread: (threadId: string) => void;
}

export function ConversationSidebar({
  threads,
  selectedThreadId,
  userRole,
  showArchived,
  onToggleArchived,
  onSelectThread,
}: ConversationSidebarProps) {
  const t = useTranslations().dashboard.messages;
  const [search, setSearch] = useState("");

  const filteredThreads = useMemo(() => {
    let result = threads;
    if (search.trim()) {
      const query = search.toLowerCase();
      result = result.filter((thread) => {
        const otherUser =
          userRole === "patient" ? thread.caregiver : thread.patient;
        return (
          otherUser.name.toLowerCase().includes(query) ||
          (thread.lastMessagePreview?.toLowerCase().includes(query) ?? false)
        );
      });
    }
    return result;
  }, [threads, search, userRole]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="font-semibold text-lg tracking-tight">{t.pageTitle}</h2>
      </div>

      <div className="px-4 pb-2">
        <div className="relative">
          <SearchIcon className="absolute start-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder={t.search.placeholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 bg-muted/50 ps-10 md:ps-10"
          />
        </div>
      </div>

      <div className="px-4 pb-2">
        <Tabs
          value={showArchived ? "archived" : "all"}
          onValueChange={(v) => onToggleArchived(v === "archived")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="all" className="text-xs">
              {t.tabs.all}
            </TabsTrigger>
            <TabsTrigger value="archived" className="text-xs">
              {t.tabs.archived}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Separator />

      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-1 p-2">
          {filteredThreads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <MessageSquareIcon className="mb-2 size-8 text-muted-foreground/50" />
              <p className="text-muted-foreground text-sm">
                {search ? t.search.noMatches : t.search.noConversations}
              </p>
            </div>
          ) : (
            filteredThreads.map((thread) => (
              <ConversationItem
                key={thread.id}
                thread={thread}
                isActive={selectedThreadId === thread.id}
                userRole={userRole}
                onClick={() => onSelectThread(thread.id)}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
