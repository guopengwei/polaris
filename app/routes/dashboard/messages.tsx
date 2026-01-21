import { MessageSquareIcon, SendIcon, UserIcon, UsersIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  useFetcher,
  useRevalidator,
  useSearchParams,
} from "react-router";
import { toast } from "sonner";

import { PageHeader } from "~/components/layout/page-header";
import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { MessageStatus } from "~/components/shared/message-status";
import { TypingIndicator } from "~/components/shared/typing-indicator";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { RouteErrorBoundary } from "~/components/ui/error-boundary";
import { Markdown } from "~/components/ui/markdown";
import { MobileBackButton } from "~/components/ui/mobile-back-button";
import { Separator } from "~/components/ui/separator";
import { Textarea } from "~/components/ui/textarea";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { toCareRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type {
  Message,
  MessageThreadWithParticipants,
} from "~/lib/services/messaging.server";
import {
  getOrCreateThread,
  getThreadMessages,
  getUserThreads,
  markMessagesAsRead,
  sendMessage,
} from "~/lib/services/messaging.server";
import { cn } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";

function useMessagesTranslations() {
  const translations = useTranslations().dashboard.messages;
  if (!translations) {
    throw new Error("Missing dashboard.messages translations");
  }
  return translations;
}

type LoaderData = {
  threads: MessageThreadWithParticipants[];
  currentThread?: MessageThreadWithParticipants;
  messages?: Message[];
  userRole: "patient" | "caregiver";
  userId: string;
};

const MESSAGES_ROUTE = "/dashboard/messages" as const;

function toIsoString(value: Date | string) {
  return value instanceof Date ? value.toISOString() : value;
}

export const meta: MetaFunction = ({ matches }) => [
  { title: getMetaDictionary(matches).dashboard.messages.breadcrumb },
];

export const handle = {
  breadcrumb: (t: (key: string) => string, loaderData?: LoaderData) => {
    const items: Array<{ label: string; to?: string }> = [];

    if (loaderData?.userRole === "patient") {
      items.push({
        label: t("dashboard.explore.breadcrumb"),
        to: "/dashboard/explore",
      });
    }

    items.push({
      label: t("dashboard.messages.breadcrumb"),
      to: MESSAGES_ROUTE,
    });

    return items;
  },
};

export async function loader({
  request,
  context: _context,
}: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const url = new URL(request.url);
  const relationshipId = url.searchParams.get("relationshipId");
  const threadId = url.searchParams.get("threadId");

  const userRole = toCareRole(user.role);

  // Get all threads for the user
  const threads = await getUserThreads({
    userId: user.id,
    userRole,
    includeArchived: false,
  });

  // If a relationshipId is provided, get or create that thread
  let currentThread: MessageThreadWithParticipants | undefined;
  let messages: Message[] | undefined;

  if (relationshipId) {
    try {
      currentThread = await getOrCreateThread({
        relationshipId,
        userId: user.id,
      });

      messages = await getThreadMessages({
        threadId: currentThread.id,
        userId: user.id,
        limit: 100,
      });

      // Mark messages as read
      await markMessagesAsRead({
        threadId: currentThread.id,
        userId: user.id,
        userRole,
      });
    } catch (error) {
      console.error("Failed to load thread:", error);
    }
  } else if (threadId) {
    // If a threadId is provided, load that thread
    currentThread = threads.find((t) => t.id === threadId);
    if (currentThread) {
      messages = await getThreadMessages({
        threadId: currentThread.id,
        userId: user.id,
        limit: 100,
      });

      // Mark messages as read
      await markMessagesAsRead({
        threadId: currentThread.id,
        userId: user.id,
        userRole,
      });
    }
  }

  return data<LoaderData>({
    threads,
    currentThread,
    messages,
    userRole,
    userId: user.id,
  });
}

export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);

  const formData = await request.formData();
  const actionType = formData.get("action");

  if (actionType === "send") {
    const threadId = formData.get("threadId");
    const content = formData.get("content");

    if (typeof threadId !== "string" || typeof content !== "string") {
      return data(
        { error: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }

    const senderRole = toCareRole(user.role);

    try {
      await sendMessage({
        threadId,
        senderId: user.id,
        senderRole,
        content,
      });
      return data({ status: "success" });
    } catch (error) {
      console.error("Failed to send message:", error);
      return data(
        { status: "error", error: uiCopy.dashboard.messages.toasts.sendFailed },
        { status: 400 },
      );
    }
  }

  return data(
    { error: uiCopy.common.messages.invalidRequest },
    { status: 400 },
  );
}

export default function MessagesRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const {
    threads,
    currentThread,
    messages: initialMessages,
    userRole,
    userId,
  } = loaderData;
  const t = useMessagesTranslations();
  const [_searchParams, setSearchParams] = useSearchParams();
  const sendFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revalidator = useRevalidator();
  const prefersReducedMotion = useReducedMotion();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);

  const lastDataRef = useRef(sendFetcher.data);

  useEffect(() => {
    if (sendFetcher.state !== "idle" || !sendFetcher.data) return;
    if (sendFetcher.data === lastDataRef.current) return;
    lastDataRef.current = sendFetcher.data;

    if (sendFetcher.data.status === "success") {
      toast.success(t.toasts.sent);
      revalidator.revalidate();
      setLiveMessage(t.toasts.sentLive);
    } else if (sendFetcher.data.error) {
      toast.error(sendFetcher.data.error ?? t.toasts.sendFailed);
      setLiveMessage(sendFetcher.data.error ?? t.toasts.sendFailed);
    }
  }, [
    sendFetcher.data,
    sendFetcher.state,
    revalidator,
    t.toasts.sent,
    t.toasts.sentLive,
    t.toasts.sendFailed,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [prefersReducedMotion]);

  const handleThreadSelect = (threadId: string) => {
    setSearchParams({ threadId });
  };

  const handleBack = () => {
    const newParams = new URLSearchParams(_searchParams);
    newParams.delete("threadId");
    newParams.delete("relationshipId");
    setSearchParams(newParams);
  };

  const showThreadList = !currentThread;

  return (
    <div className="flex flex-col gap-6">
      <div aria-live="assertive" className="sr-only">
        {liveMessage}
      </div>

      <div
        className={cn(
          "flex flex-col gap-6",
          !showThreadList && "hidden md:flex",
        )}
      >
        <PageHeader
          size="lg"
          title={
            <span className="inline-flex items-center gap-2">
              <MessageSquareIcon className="size-5 text-primary" aria-hidden />
              {t.pageTitle}
            </span>
          }
          description={
            userRole === "patient"
              ? t.pageDescriptionPatient
              : t.pageDescriptionCaregiver
          }
        />
      </div>

      {threads.length === 0 ? (
        <WorkspaceActionCard
          title={t.emptyThreads.title}
          description={
            userRole === "patient"
              ? t.emptyThreads.descriptionPatient
              : t.emptyThreads.descriptionCaregiver
          }
          icon={<UsersIcon className="size-5" aria-hidden />}
        />
      ) : (
        <div className="grid gap-6 lg:h-[70svh] lg:grid-cols-[320px,1fr]">
          {/* Thread List */}
          <Card
            className={cn(
              "flex min-h-0 flex-col border-border/70 bg-background",
              !showThreadList && "hidden lg:flex",
            )}
          >
            <CardHeader>
              <CardTitle className="text-base">{t.threadsTitle}</CardTitle>
            </CardHeader>
            <CardContent className="min-h-0 flex-1 space-y-2 overflow-y-auto">
              {threads.map((thread) => (
                <ThreadListItem
                  key={thread.id}
                  thread={thread}
                  isActive={currentThread?.id === thread.id}
                  userRole={userRole}
                  onClick={() => handleThreadSelect(thread.id)}
                />
              ))}
            </CardContent>
          </Card>

          {/* Message View */}
          {currentThread && initialMessages ? (
            <MessageThread
              thread={currentThread}
              messages={initialMessages}
              userRole={userRole}
              userId={userId}
              fetcher={sendFetcher}
              messagesEndRef={messagesEndRef}
              onBack={handleBack}
            />
          ) : (
            <Card className="hidden min-h-0 flex-col border-border/70 bg-background lg:flex">
              <CardContent className="flex min-h-0 flex-1 items-center justify-center">
                <WorkspaceActionCard
                  title={t.selectThread.title}
                  description={t.selectThread.description}
                  icon={<MessageSquareIcon className="size-5" aria-hidden />}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function ThreadListItem({
  thread,
  isActive,
  userRole,
  onClick,
}: {
  thread: MessageThreadWithParticipants;
  isActive: boolean;
  userRole: "patient" | "caregiver";
  onClick: () => void;
}) {
  const t = useMessagesTranslations();
  const formatRelativeTime = useRelativeTimeFormatter();
  const otherUser = userRole === "patient" ? thread.caregiver : thread.patient;
  const unreadCount =
    userRole === "patient"
      ? thread.unreadCountPatient
      : thread.unreadCountCaregiver;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg border p-3 text-left transition-colors ${
        isActive
          ? "border-primary bg-primary/10"
          : "border-border/60 bg-muted/20 hover:bg-muted/40"
      }`}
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
        {unreadCount > 0 ? (
          <Badge variant="default" className="shrink-0">
            {unreadCount}
          </Badge>
        ) : null}
      </div>
      {thread.lastMessageAt ? (
        <p className="mt-2 text-muted-foreground text-xs">
          {formatRelativeTime(toIsoString(thread.lastMessageAt))}
        </p>
      ) : null}
    </button>
  );
}

function MessageThread({
  thread,
  messages,
  userRole,
  userId,
  fetcher,
  messagesEndRef,
  onBack,
}: {
  thread: MessageThreadWithParticipants;
  messages: Message[];
  userRole: "patient" | "caregiver";
  userId: string;
  fetcher: ReturnType<typeof useFetcher>;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  onBack?: () => void;
}) {
  const otherUser = userRole === "patient" ? thread.caregiver : thread.patient;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageInputId = useId();
  const [isTyping, setIsTyping] = useState(false);
  const t = useMessagesTranslations();
  const prefersReducedMotion = useReducedMotion();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    fetcher.submit(formData, { method: "post" });
    if (textareaRef.current) {
      textareaRef.current.value = "";
    }
    setIsTyping(false);
  };

  // Keyboard shortcut: Cmd/Ctrl + Enter to send
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      const form = e.currentTarget.form;
      if (form) {
        handleSubmit(new Event("submit") as unknown as React.FormEvent);
      }
    }
  };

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

  // Auto-scroll when new messages arrive or optimistic message is added
  useEffect(() => {
    const node = messagesEndRef.current;
    if (messages.length === 0 && !optimisticMessage) {
      return;
    }

    node?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [
    messagesEndRef,
    messages.length,
    optimisticMessage,
    prefersReducedMotion,
  ]);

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

      <CardContent className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && !optimisticMessage ? (
          <div className="flex h-full items-center justify-center">
            <WorkspaceActionCard
              title={t.threadEmptyState.title}
              description={t.threadEmptyState.description}
              icon={<MessageSquareIcon className="size-5" aria-hidden />}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {messages
              .slice()
              .reverse()
              .map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isOwn={message.senderId === userId}
                  userRole={userRole}
                />
              ))}
            {optimisticMessage && (
              <MessageBubble
                key={optimisticMessage.id}
                message={optimisticMessage}
                isOwn={true}
                userRole={userRole}
                isOptimistic={true}
              />
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
        {isTyping && !optimisticMessage && (
          <TypingIndicator name={otherUser.name} className="px-3" />
        )}
      </CardContent>

      <Separator />

      <div className="p-4">
        <fetcher.Form method="post" onSubmit={handleSubmit}>
          <input type="hidden" name="action" value="send" />
          <input type="hidden" name="threadId" value={thread.id} />
          <div className="flex gap-2">
            <label htmlFor={messageInputId} className="sr-only">
              {t.input.label}
            </label>
            <Textarea
              ref={textareaRef}
              id={messageInputId}
              name="content"
              placeholder={t.input.placeholder}
              className="min-h-[80px] resize-none"
              onKeyDown={handleKeyDown}
              onChange={(e) => setIsTyping(e.target.value.length > 0)}
              required
            />
            <Button
              type="submit"
              size="icon"
              loading={fetcher.state !== "idle"}
              className="shrink-0"
              aria-label={t.input.sendAria}
            >
              <SendIcon className="size-4" aria-hidden="true" />
            </Button>
          </div>
          <p className="mt-2 text-muted-foreground text-xs">
            {t.input.shortcutHint}
          </p>
        </fetcher.Form>
      </div>
    </Card>
  );
}

function MessageBubble({
  message,
  isOwn,
  userRole,
  isOptimistic = false,
}: {
  message: Message;
  isOwn: boolean;
  userRole: "patient" | "caregiver";
  isOptimistic?: boolean;
}) {
  const formatRelativeTime = useRelativeTimeFormatter();

  // Determine message status for own messages
  let messageStatus: "sending" | "sent" | "delivered" | "read" = "sent";
  if (isOptimistic) {
    messageStatus = "sending";
  } else if (isOwn) {
    // Check if the other party has read it
    const isReadByOther =
      userRole === "patient" ? message.readByCaregiver : message.readByPatient;

    messageStatus = isReadByOther ? "read" : "delivered";
  }

  return (
    <div
      className={`flex ${isOwn ? "justify-end" : "justify-start"} transition-opacity ${isOptimistic ? "opacity-70" : "opacity-100"}`}
    >
      <div
        className={`max-w-[70%] rounded-lg p-3 transition-all sm:max-w-[60%] ${
          isOwn
            ? "bg-primary text-primary-foreground"
            : "border border-border bg-muted"
        }`}
      >
        <Markdown
          className={cn(
            "[&>*]:overflow-wrap-anywhere text-sm",
            isOwn ? "text-primary-foreground" : "text-foreground",
          )}
        >
          {message.content}
        </Markdown>
        <div
          className={`mt-2 flex items-center gap-2 text-xs ${
            isOwn ? "text-primary-foreground/70" : "text-muted-foreground"
          }`}
        >
          <time dateTime={message.createdAt.toISOString()}>
            {formatRelativeTime(message.createdAt.toISOString())}
          </time>
          {isOwn && <MessageStatus status={messageStatus} />}
        </div>
      </div>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary };
