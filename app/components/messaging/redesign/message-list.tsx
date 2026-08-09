import { Loader2Icon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Button } from "~/components/ui/button";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { useTranslations } from "~/lib/i18n/context";
import type { Message } from "~/lib/services/messaging.server";
import {
  isDifferentDay,
  MessageDateSeparator,
} from "../message-date-separator";
import { NewMessagesDivider } from "../new-messages-divider";
import { MessageBubble } from "./message-bubble";

interface MessageListProps {
  messages: Message[];
  userId: string;
  userRole: "patient" | "caregiver";
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  optimisticMessage?: Message | null;
  unreadCount: number;
  loadError?: string | null;
}

export function MessageList({
  messages,
  userId,
  userRole,
  hasMore,
  isLoadingMore,
  onLoadMore,
  optimisticMessage,
  unreadCount,
  loadError,
}: MessageListProps) {
  const prefersReducedMotion = useReducedMotion();
  const commonT = useTranslations().common;
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const previousBoundsRef = useRef<{
    firstId: string | null;
    lastId: string | null;
  }>({
    firstId: null,
    lastId: null,
  });
  const previousScrollHeightRef = useRef(0);
  const wasNearBottomRef = useRef(true);

  const updateNearBottom = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    wasNearBottomRef.current = distanceFromBottom <= 120;
  };

  // Preserve the reading anchor when history is prepended.
  useLayoutEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const nextFirstId = messages[0]?.id ?? null;
    const nextLastId = messages[messages.length - 1]?.id ?? null;
    const previous = previousBoundsRef.current;
    const prepended =
      previous.firstId !== null &&
      nextFirstId !== previous.firstId &&
      nextLastId === previous.lastId;

    if (prepended && previousScrollHeightRef.current > 0) {
      container.scrollTop +=
        container.scrollHeight - previousScrollHeightRef.current;
    }

    previousScrollHeightRef.current = container.scrollHeight;
  }, [messages]);

  // Auto-scroll only when the reader is already following the latest message.
  useEffect(() => {
    if (messages.length === 0 && !optimisticMessage) return;

    const nextFirstId = messages[0]?.id ?? null;
    const nextLastId = messages[messages.length - 1]?.id ?? null;
    const previous = previousBoundsRef.current;
    const appended = previous.lastId !== null && nextLastId !== previous.lastId;
    const prepended =
      previous.firstId !== null &&
      nextFirstId !== previous.firstId &&
      nextLastId === previous.lastId;
    const initialRender = previous.firstId === null && previous.lastId === null;

    if (
      (initialRender ||
        optimisticMessage ||
        (appended && wasNearBottomRef.current)) &&
      !prepended
    ) {
      messagesEndRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
      wasNearBottomRef.current = true;
    }

    previousBoundsRef.current = {
      firstId: nextFirstId,
      lastId: nextLastId,
    };
  }, [messages, optimisticMessage, prefersReducedMotion]);

  // Intersection Observer for loading more
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [onLoadMore]);

  // Logic for grouping and dividers
  const newMessagesDividerIndex =
    unreadCount > 0 ? messages.length - unreadCount : -1;
  const metadataByIndex = useMemo(
    () =>
      messages.map((message, index) => {
        const previousMessage = messages[index - 1];
        const nextMessage = messages[index + 1];

        const isGroupedWithPrevious =
          Boolean(previousMessage) &&
          previousMessage?.senderId === message.senderId &&
          message.createdAt.getTime() - previousMessage.createdAt.getTime() <
            120_000;

        const isLastInGroup =
          !nextMessage ||
          nextMessage.senderId !== message.senderId ||
          nextMessage.createdAt.getTime() - message.createdAt.getTime() >=
            120_000;

        return {
          showDateSeparator:
            index === 0 ||
            (previousMessage &&
              isDifferentDay(previousMessage.createdAt, message.createdAt)),
          showNewMessagesDivider: index === newMessagesDividerIndex,
          isGroupedWithPrevious,
          isLastInGroup,
          showTimestamp: isLastInGroup,
        };
      }),
    [messages, newMessagesDividerIndex],
  );

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-y-auto px-4 py-4"
      onScroll={updateNearBottom}
    >
      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          {isLoadingMore && (
            <output
              aria-label={commonT.status.loading}
              className="flex items-center justify-center"
            >
              <Loader2Icon
                className="size-5 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            </output>
          )}
        </div>
      )}

      {loadError ? (
        <div
          className="mb-3 flex flex-col items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-center"
          role="alert"
        >
          <p className="text-destructive text-sm">{loadError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLoadMore}
          >
            {commonT.actions.reloadPage}
          </Button>
        </div>
      ) : null}

      {messages.map((message, index) => {
        const metadata = metadataByIndex[index];

        return (
          <div key={message.id}>
            {metadata?.showDateSeparator && (
              <MessageDateSeparator date={message.createdAt} />
            )}
            {metadata?.showNewMessagesDivider && <NewMessagesDivider />}
            <MessageBubble
              message={message}
              isOwn={message.senderId === userId}
              userRole={userRole}
              isGrouped={metadata?.isGroupedWithPrevious}
              isLastInGroup={metadata?.isLastInGroup}
              showTimestamp={metadata?.showTimestamp}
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
          isGrouped={false}
          isLastInGroup={true}
        />
      )}
      <div ref={messagesEndRef} className="h-px" />
    </div>
  );
}
