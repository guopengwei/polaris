import { Loader2Icon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import type { Message } from "~/lib/services/messaging.server";
import {
  isDifferentDay,
  MessageDateSeparator,
} from "../message-date-separator";
import { NewMessagesDivider } from "../new-messages-divider";
import { useVisibleReadReceipts } from "../use-visible-read-receipts";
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
  canMutate?: boolean;
  receiptThreadId?: string;
  onReadAcknowledged?: () => void;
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
  canMutate = true,
  receiptThreadId,
  onReadAcknowledged,
}: MessageListProps) {
  const prefersReducedMotion = useReducedMotion();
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

  const unreadMessageIds = useMemo(
    () =>
      messages
        .filter(
          (message) =>
            message.threadId === receiptThreadId &&
            message.senderId !== userId &&
            !(userRole === "patient"
              ? message.readByPatient
              : message.readByCaregiver),
        )
        .map((message) => message.id),
    [messages, receiptThreadId, userId, userRole],
  );
  useVisibleReadReceipts({
    root: scrollContainerRef,
    threadId: canMutate ? (receiptThreadId ?? null) : null,
    messageIds: unreadMessageIds,
    onAcknowledged: onReadAcknowledged,
  });

  const previousGeometry = useRef({ height: 0, top: 0 });
  // Preserve the viewed row when an older page is prepended.
  useLayoutEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const previous = previousBoundsRef.current;
    if (
      previous.firstId &&
      messages[0]?.id !== previous.firstId &&
      messages.at(-1)?.id === previous.lastId
    )
      container.scrollTop =
        previousGeometry.current.top +
        container.scrollHeight -
        previousGeometry.current.height;
    previousGeometry.current = {
      height: container.scrollHeight,
      top: container.scrollTop,
    };
  }, [messages]);
  // Auto-scroll when new messages arrive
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

    if ((initialRender || appended || optimisticMessage) && !prepended) {
      messagesEndRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }

    previousBoundsRef.current = {
      firstId: nextFirstId,
      lastId: nextLastId,
    };
  }, [messages, optimisticMessage, prefersReducedMotion]);

  // Intersection Observer for loading more
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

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
      onScroll={() => {
        const node = scrollContainerRef.current;
        if (node)
          previousGeometry.current = {
            height: node.scrollHeight,
            top: node.scrollTop,
          };
      }}
      className="flex-1 overflow-y-auto px-4 py-4"
      style={{ overflowAnchor: "none" }}
    >
      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          {isLoadingMore && (
            <Loader2Icon className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" />
          )}
        </div>
      )}

      {messages.map((message, index) => {
        const metadata = metadataByIndex[index];

        return (
          <div key={message.id}>
            {metadata?.showDateSeparator && (
              <MessageDateSeparator date={message.createdAt} />
            )}
            {metadata?.showNewMessagesDivider && <NewMessagesDivider />}
            <div data-read-receipt-id={message.id}>
              <MessageBubble
                message={message}
                isOwn={message.senderId === userId}
                userRole={userRole}
                isGrouped={metadata?.isGroupedWithPrevious}
                isLastInGroup={metadata?.isLastInGroup}
                showTimestamp={metadata?.showTimestamp}
                canMutate={canMutate}
              />
            </div>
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
          canMutate={canMutate}
        />
      )}
      <div ref={messagesEndRef} className="h-px" />
    </div>
  );
}
