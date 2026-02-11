import { Loader2Icon } from "lucide-react";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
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
}: MessageListProps) {
  const prefersReducedMotion = useReducedMotion();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (messages.length === 0 && !optimisticMessage) return;
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [messages.length, optimisticMessage, prefersReducedMotion]);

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

  const isGroupedWithPrevious = (index: number): boolean => {
    if (index === 0) return false;
    const prev = messages[index - 1];
    const curr = messages[index];
    if (!prev || !curr) return false;
    if (prev.senderId !== curr.senderId) return false;
    const diffMs = curr.createdAt.getTime() - prev.createdAt.getTime();
    return diffMs < 120_000;
  };

  const isLastInGroup = (index: number): boolean => {
    const curr = messages[index];
    if (!curr) return true;
    const next = messages[index + 1];
    if (!next) return true;
    if (next.senderId !== curr.senderId) return true;
    const diffMs = next.createdAt.getTime() - curr.createdAt.getTime();
    return diffMs >= 120_000;
  };

  const shouldShowTimestamp = (index: number): boolean => {
    return isLastInGroup(index); // Simplify: only show timestamp for last in group or if hovered (handled in bubble)
  };

  return (
    <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4">
      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          {isLoadingMore && (
            <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
          )}
        </div>
      )}

      {messages.map((message, index) => {
        const prevMessage = messages[index - 1];
        const showDateSep =
          index === 0 ||
          (prevMessage &&
            isDifferentDay(prevMessage.createdAt, message.createdAt));

        const showNewDivider = index === newMessagesDividerIndex;

        return (
          <div key={message.id}>
            {showDateSep && <MessageDateSeparator date={message.createdAt} />}
            {showNewDivider && <NewMessagesDivider />}
            <MessageBubble
              message={message}
              isOwn={message.senderId === userId}
              userRole={userRole}
              isGrouped={isGroupedWithPrevious(index)}
              isLastInGroup={isLastInGroup(index)}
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
          isGrouped={false}
          isLastInGroup={true}
        />
      )}
      <div ref={messagesEndRef} className="h-px" />
    </div>
  );
}
