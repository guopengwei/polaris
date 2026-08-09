import { ArrowLeftIcon, MoreVerticalIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { useTranslations } from "~/lib/i18n/context";
import { patientRoutes, supportPatientRoutes } from "~/lib/routes";
import type {
  Message,
  MessageThreadWithParticipants,
} from "~/lib/services/messaging.server";
import { getAvatarUrl } from "~/lib/utils";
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
}

export function ConversationView({
  thread,
  messages,
  userRole,
  userId,
  unreadCount,
  fetcher,
  onBack,
}: ConversationViewProps) {
  const t = useTranslations().dashboard.messages;
  const otherUser = userRole === "patient" ? thread.caregiver : thread.patient;
  const { avatarUrl } = getAvatarUrl(otherUser.image, otherUser.name);
  const archiveFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revalidator = useRevalidator();
  const lastArchiveDataRef = useRef(archiveFetcher.data);
  const isArchived =
    userRole === "patient"
      ? thread.archivedByPatient
      : thread.archivedByCaregiver;
  const profilePath =
    userRole === "patient"
      ? patientRoutes.caregivers()
      : supportPatientRoutes.workspace(thread.patientId);

  // State for pagination (same logic as original)
  const [olderMessages, setOlderMessages] = useState<Message[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [paginationError, setPaginationError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(messages.length >= 100);
  const activeThreadIdRef = useRef<string | null>(null);
  const paginationRequestIdRef = useRef(0);
  const paginationAbortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (activeThreadIdRef.current === thread.id) return;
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
    setPaginationError(null);
    setHasMore(messages.length >= 100);
  }, [messages.length, thread.id]);

  useEffect(() => {
    if (archiveFetcher.state !== "idle" || !archiveFetcher.data) return;
    if (archiveFetcher.data === lastArchiveDataRef.current) return;
    lastArchiveDataRef.current = archiveFetcher.data;

    if (archiveFetcher.data.status === "success") {
      toast.success(isArchived ? t.toasts.unarchived : t.toasts.archived);
      revalidator.revalidate();
      onBack?.();
      return;
    }

    toast.error(archiveFetcher.data.error ?? t.apiErrors.failedToArchiveThread);
  }, [
    archiveFetcher.data,
    archiveFetcher.state,
    isArchived,
    onBack,
    revalidator,
    t.apiErrors.failedToArchiveThread,
    t.toasts.archived,
    t.toasts.unarchived,
  ]);

  // Combine messages while avoiding overlap after polling refreshes the window.
  const allMessages = useMemo(() => {
    const currentMessageIds = new Set(messages.map((message) => message.id));
    return [
      ...olderMessages.filter((message) => !currentMessageIds.has(message.id)),
      ...messages,
    ];
  }, [olderMessages, messages]);

  // Optimistic message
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

  // Pagination Logic
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const requestedThreadId = thread.id;
    const requestId = paginationRequestIdRef.current + 1;
    const abortController = new AbortController();

    paginationRequestIdRef.current = requestId;
    paginationAbortControllerRef.current = abortController;
    setLoadingMore(true);
    setPaginationError(null);

    try {
      const offset = olderMessages.length + messages.length;
      const res = await fetch(
        `/api/messages?threadId=${thread.id}&offset=${offset}&limit=50`,
        { signal: abortController.signal },
      );
      if (!res.ok) {
        throw new Error("message_pagination_failed");
      }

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
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      if (
        activeThreadIdRef.current === requestedThreadId &&
        paginationRequestIdRef.current === requestId
      ) {
        setPaginationError(t.apiErrors.failedToGetMessages);
      }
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
    olderMessages.length,
    messages.length,
    thread.id,
    t.apiErrors.failedToGetMessages,
  ]);

  const handleArchive = () => {
    archiveFetcher.submit(
      {
        action: "archive",
        threadId: thread.id,
        archived: String(!isArchived),
      },
      { method: "post" },
    );
  };

  return (
    <div className="flex h-full flex-col">
      {/* Sticky Header */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b bg-background px-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2 h-11 w-11 lg:hidden"
              onClick={onBack}
              aria-label={t.threadsTitle}
            >
              <ArrowLeftIcon className="size-5" aria-hidden="true" />
            </Button>
          )}
          <Avatar className="size-9 border">
            <AvatarImage
              src={avatarUrl ?? undefined}
              alt={otherUser.name}
              referrerPolicy="no-referrer"
            />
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

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t.actions.messageActions}
            >
              <MoreVerticalIcon
                className="size-5 text-muted-foreground"
                aria-hidden="true"
              />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link to={profilePath}>{t.dropdown.viewProfile}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={handleArchive}
              disabled={archiveFetcher.state !== "idle"}
            >
              {isArchived ? t.archive.unarchive : t.dropdown.archiveThread}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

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
            loadError={paginationError}
          />
        )}
      </div>

      {/* Composer */}
      <div className="border-t bg-background">
        <MessageComposer threadId={thread.id} fetcher={fetcher} />
      </div>
    </div>
  );
}
