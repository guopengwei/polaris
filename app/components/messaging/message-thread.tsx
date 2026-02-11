import { Loader2Icon, UserIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { useFetcher } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
import { Separator } from "~/components/ui/separator";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import type {
  Message,
  MessageThreadWithParticipants,
} from "~/lib/services/messaging.server";
import { EmptyThread } from "./empty-states";
import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";
import { isDifferentDay, MessageDateSeparator } from "./message-date-separator";
import { NewMessagesDivider } from "./new-messages-divider";

interface MessageThreadProps {
  thread: MessageThreadWithParticipants;
  messages: Message[];
  userRole: "patient" | "caregiver";
  userId: string;
  unreadCount: number;
  fetcher: ReturnType<typeof useFetcher>;
  onBack?: () => void;
}

export function MessageThread({
  thread,
  messages,
  userRole,
  userId,
  unreadCount,
  fetcher,
  onBack,
}: MessageThreadProps) {
  const otherUser = userRole === "patient" ? thread.caregiver : thread.patient;
  const prefersReducedMotion = useReducedMotion();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [olderMessages, setOlderMessages] = useState<Message[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(messages.length >= 100);

  // Combine older + current messages
  const allMessages = useMemo(
    () => [...olderMessages, ...messages],
    [olderMessages, messages],
  );

  // Optimistic message from form data
  const optimisticMessage = fetcher.formData
    ? {
        id: `temp-${Date.now()}`,
        content: fetcher.formData.get("content") as string,
        senderId: userId,
        senderRole: userRole,
        createdAt: new Date(),
        threadId: thread.id,
        readByPatient: userRole === "patient",
        readByCaregiver: userRole === "caregiver",
        readByPatientAt: null,
        readByCaregiverAt: null,
        contentType: "text/markdown" as const,
        editedAt: null,
        deletedAt: null,
        metadata: null,
        updatedAt: new Date(),
      }
    : null;

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (allMessages.length === 0 && !optimisticMessage) return;
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [allMessages.length, optimisticMessage, prefersReducedMotion]);

  // Load more (older messages) via IntersectionObserver
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);

    const container = scrollContainerRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;

    try {
      const offset = olderMessages.length + messages.length;
      const res = await fetch(
        `/api/messages?threadId=${thread.id}&offset=${offset}&limit=50`,
      );
      if (!res.ok) return;

      const body = (await res.json()) as { messages?: Message[] };
      const fetched = body.messages ?? [];

      if (fetched.length < 50) setHasMore(false);
      if (fetched.length > 0) {
        // Parse date strings back to Date objects
        const parsed = fetched.map((m) => ({
          ...m,
          createdAt: new Date(m.createdAt),
          updatedAt: new Date(m.updatedAt),
          readByPatientAt: m.readByPatientAt
            ? new Date(m.readByPatientAt)
            : null,
          readByCaregiverAt: m.readByCaregiverAt
            ? new Date(m.readByCaregiverAt)
            : null,
          editedAt: m.editedAt ? new Date(m.editedAt) : null,
          deletedAt: m.deletedAt ? new Date(m.deletedAt) : null,
        }));
        setOlderMessages((prev) => [...parsed, ...prev]);

        // Preserve scroll position after prepending
        requestAnimationFrame(() => {
          if (container) {
            const newScrollHeight = container.scrollHeight;
            container.scrollTop += newScrollHeight - prevScrollHeight;
          }
        });
      }
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, olderMessages.length, messages.length, thread.id]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  // Compute the index where "new messages" divider should appear
  const newMessagesDividerIndex =
    unreadCount > 0 ? allMessages.length - unreadCount : -1;

  // Message grouping: consecutive messages from same sender within 2 min
  const isGroupedWithPrevious = (index: number): boolean => {
    if (index === 0) return false;
    const prev = allMessages[index - 1];
    const curr = allMessages[index];
    if (!prev || !curr) return false;
    if (prev.senderId !== curr.senderId) return false;
    const diffMs = curr.createdAt.getTime() - prev.createdAt.getTime();
    return diffMs < 120_000;
  };

  const shouldShowTimestamp = (index: number): boolean => {
    const next = allMessages[index + 1];
    const curr = allMessages[index];
    if (!next || !curr) return true;
    if (next.senderId !== curr.senderId) return true;
    const diffMs = next.createdAt.getTime() - curr.createdAt.getTime();
    return diffMs >= 120_000;
  };

  return (
    <Card className="flex h-full min-h-0 flex-col border-border/70 bg-background">
      <CardHeader className="border-b px-4 py-3">
        <div className="flex items-center gap-3">
          {onBack && <MobileBackButton className="-ml-2" onBack={onBack} />}
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <UserIcon className="size-5 text-primary" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-base">{otherUser.name}</CardTitle>
            <p className="text-muted-foreground text-xs">{otherUser.email}</p>
          </div>
        </div>
      </CardHeader>

      <CardContent
        ref={scrollContainerRef}
        className="min-h-0 flex-1 overflow-y-auto p-4"
      >
        {allMessages.length === 0 && !optimisticMessage ? (
          <div className="flex h-full items-center justify-center">
            <EmptyThread />
          </div>
        ) : (
          <div>
            {/* Sentinel for loading older messages */}
            {hasMore && (
              <div ref={sentinelRef} className="flex justify-center py-2">
                {loadingMore && (
                  <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
                )}
              </div>
            )}

            {allMessages.map((message, index) => {
              const prevMessage = allMessages[index - 1];
              const showDateSep =
                index === 0 ||
                (prevMessage &&
                  isDifferentDay(prevMessage.createdAt, message.createdAt));

              const showNewDivider = index === newMessagesDividerIndex;

              return (
                <div key={message.id}>
                  {showDateSep && (
                    <MessageDateSeparator date={message.createdAt} />
                  )}
                  {showNewDivider && <NewMessagesDivider />}
                  <MessageBubble
                    message={message}
                    isOwn={message.senderId === userId}
                    userRole={userRole}
                    isGrouped={isGroupedWithPrevious(index)}
                    showTimestamp={shouldShowTimestamp(index)}
                  />
                </div>
              );
            })}

            {optimisticMessage && (
              <MessageBubble
                message={optimisticMessage}
                isOwn={true}
                userRole={userRole}
                isOptimistic={true}
              />
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </CardContent>

      <Separator />

      <MessageComposer threadId={thread.id} fetcher={fetcher} />
    </Card>
  );
}
