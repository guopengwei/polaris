import { ArrowLeftIcon, MoreVerticalIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useTranslations } from "~/lib/i18n/context";
import type {
  Message,
  MessageThreadWithParticipants,
} from "~/lib/services/messaging.server";
import { EmptyThread } from "../empty-states";
import { MessageComposer } from "./message-composer";
import { MessageList } from "./message-list";

interface ConversationViewProps {
  thread: MessageThreadWithParticipants;
  messages: Message[];
  userRole: "patient" | "caregiver";
  userId: string;
  unreadCount: number;
  fetcher: ReturnType<typeof useFetcher>;
  onBack?: () => void;
  onReadPage?: () => void;
  canWrite?: boolean;
}

export function ConversationView({
  thread,
  messages,
  userRole,
  userId,
  unreadCount,
  fetcher,
  onBack,
  onReadPage,
  canWrite = true,
}: ConversationViewProps) {
  const translations = useTranslations();
  const t = translations.dashboard.messages;
  const archiveFetcher = useFetcher<{ success?: boolean; error?: string }>();
  const archived =
    userRole === "patient"
      ? thread.archivedByPatient
      : thread.archivedByCaregiver;
  const otherUser = userRole === "patient" ? thread.caregiver : thread.patient;

  // State for pagination (same logic as original)
  const [olderMessages, setOlderMessages] = useState<Message[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(messages.length >= 100);
  const activeThreadIdRef = useRef(thread.id);
  const paginationRequestIdRef = useRef(0);
  const paginationAbortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    activeThreadIdRef.current = thread.id;
    paginationRequestIdRef.current += 1;
    paginationAbortControllerRef.current?.abort();
    paginationAbortControllerRef.current = null;

    if (!thread.id) {
      setHasMore(false);
      return;
    }

    setOlderMessages([]);
    setLoadingMore(false);
    setHasMore(messages.length >= 100);
    return () => {
      paginationRequestIdRef.current += 1;
      paginationAbortControllerRef.current?.abort();
    };
  }, [thread.id, messages.length]);

  const displayedRef = useRef<Message[]>([]);
  // Reconcile every previously displayed message, including rows outside the newest page.
  useEffect(() => {
    const controller = new AbortController();
    displayedRef.current = displayedRef.current.filter(
      (m) => m.threadId === thread.id,
    );
    const ids = displayedRef.current
      .filter((m) => !messages.some((current) => current.id === m.id))
      .map((m) => m.id);
    const retained = displayedRef.current.filter((m) => ids.includes(m.id));
    setOlderMessages(retained);
    if (ids.length)
      void (async () => {
        const refreshed: Message[] = [];
        for (let offset = 0; offset < ids.length; offset += 75) {
          const query = new URLSearchParams({
            threadId: thread.id,
            limit: "75",
            messageIds: ids.slice(offset, offset + 75).join(","),
          });
          const response = await fetch(`/api/messages?${query}`, {
            signal: controller.signal,
          });
          if (!response.ok) return;
          const body = (await response.json()) as { messages: Message[] };
          refreshed.push(...body.messages.map(parseMessageDates));
        }
        if (!controller.signal.aborted)
          setOlderMessages((current) => [
            ...current.filter((message) => !ids.includes(message.id)),
            ...refreshed,
          ]);
      })().catch(() => {});
    return () => controller.abort();
  }, [messages, thread.id]);

  // Combine messages
  const allMessages = useMemo(
    () =>
      Array.from(
        new Map(
          [...olderMessages, ...messages].map((message) => [
            message.id,
            message,
          ]),
        ).values(),
      ).sort(
        (a, b) =>
          a.createdAt.getTime() - b.createdAt.getTime() ||
          a.id.localeCompare(b.id),
      ),
    [olderMessages, messages],
  );

  useEffect(() => {
    displayedRef.current = allMessages;
  }, [allMessages]);

  // Optimistic message
  const optimisticMessage =
    canWrite &&
    fetcher.state === "submitting" &&
    fetcher.formData?.get("action") === "send" &&
    fetcher.formData.get("threadId") === thread.id &&
    fetcher.formData.get("operationId") &&
    fetcher.formData.get("content")
      ? {
          id: `temp-${fetcher.formData.get("operationId")}`,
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

  // Pagination Logic
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const requestedThreadId = thread.id;
    const requestId = paginationRequestIdRef.current + 1;
    const abortController = new AbortController();

    paginationRequestIdRef.current = requestId;
    paginationAbortControllerRef.current = abortController;
    setLoadingMore(true);

    try {
      const oldest = allMessages[0];
      if (!oldest) return;
      const res = await fetch(
        `/api/messages?threadId=${encodeURIComponent(thread.id)}&beforeId=${encodeURIComponent(oldest.id)}&beforeAt=${oldest.createdAt.getTime()}&limit=50&markRead=${canWrite}`,
        { signal: abortController.signal },
      );
      if (!res.ok) return;

      const body = (await res.json()) as { messages?: Message[] };
      const fetched = body.messages ?? [];

      if (
        abortController.signal.aborted ||
        activeThreadIdRef.current !== requestedThreadId ||
        paginationRequestIdRef.current !== requestId
      ) {
        return;
      }

      if (fetched.length < 50) setHasMore(false);
      if (fetched.length > 0) {
        // Parse date strings back to Date objects
        const parsed = fetched.map(parseMessageDates);
        setOlderMessages((prev) => [...parsed, ...prev]);
        if (
          canWrite &&
          parsed.some((row) =>
            userRole === "patient" ? !row.readByPatient : !row.readByCaregiver,
          )
        )
          onReadPage?.();
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setHasMore(true);
    } finally {
      if (paginationAbortControllerRef.current === abortController) {
        paginationAbortControllerRef.current = null;
      }

      if (
        activeThreadIdRef.current === requestedThreadId &&
        paginationRequestIdRef.current === requestId
      ) {
        setLoadingMore(false);
      }
    }
  }, [
    loadingMore,
    hasMore,
    allMessages,
    thread.id,
    canWrite,
    userRole,
    onReadPage,
  ]);

  return (
    <div className="flex h-full flex-col">
      {/* Sticky Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b bg-background px-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              className="-ms-2 h-11 w-11 lg:hidden"
              onClick={onBack}
              aria-label={translations.common.actions.back}
            >
              <ArrowLeftIcon className="size-5" />
            </Button>
          )}
          <Avatar className="size-9 border">
            <AvatarImage src={otherUser.image ?? undefined} />
            <AvatarFallback>
              {otherUser.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="font-semibold text-sm">{otherUser.name}</span>
            <span className="text-muted-foreground text-xs">
              {otherUser.email}
            </span>
          </div>
        </div>

        {canWrite ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={translations.common.actions.more}
              >
                <MoreVerticalIcon className="size-5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={archiveFetcher.state !== "idle"}
                onSelect={() => {
                  void archiveFetcher.submit(
                    {
                      action: "archive",
                      threadId: thread.id,
                      archived: String(!archived),
                    },
                    { method: "post", action: "/api/messages" },
                  );
                }}
              >
                {archived ? t.archive.unarchive : t.dropdown.archiveThread}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </header>

      {archiveFetcher.data?.error ? (
        <p role="alert">{archiveFetcher.data.error}</p>
      ) : null}
      {/* Message List */}
      <div className="flex min-h-0 flex-1 flex-col bg-muted/5">
        {allMessages.length === 0 && !optimisticMessage ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyThread />
          </div>
        ) : (
          <MessageList
            messages={allMessages}
            userId={userId}
            userRole={userRole}
            hasMore={hasMore}
            isLoadingMore={loadingMore}
            onLoadMore={loadMore}
            optimisticMessage={optimisticMessage}
            unreadCount={unreadCount}
            canMutate={canWrite}
          />
        )}
      </div>

      {/* Composer */}
      {canWrite ? (
        <div className="border-t bg-background">
          <MessageComposer
            key={thread.id}
            threadId={thread.id}
            fetcher={fetcher}
          />
        </div>
      ) : (
        <p
          className="border-t bg-muted/30 px-4 py-4 text-center text-muted-foreground text-sm"
          role="status"
        >
          {translations.supportWorkspace.messages.errors["manage-required"]}
        </p>
      )}
    </div>
  );
}

function parseMessageDates(m: Message): Message {
  return {
    ...m,
    createdAt: new Date(m.createdAt),
    updatedAt: new Date(m.updatedAt),
    readByPatientAt: m.readByPatientAt ? new Date(m.readByPatientAt) : null,
    readByCaregiverAt: m.readByCaregiverAt
      ? new Date(m.readByCaregiverAt)
      : null,
    editedAt: m.editedAt ? new Date(m.editedAt) : null,
    deletedAt: m.deletedAt ? new Date(m.deletedAt) : null,
  };
}
