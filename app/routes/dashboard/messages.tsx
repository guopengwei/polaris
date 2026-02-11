import { MessageSquareIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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
import {
  EmptyThreads,
  SelectThreadPlaceholder,
} from "~/components/messaging/empty-states";
import { MessageThread } from "~/components/messaging/message-thread";
import { ThreadListPanel } from "~/components/messaging/thread-list-panel";
import { useMessagePolling } from "~/components/messaging/use-message-polling";
import { Card, CardContent } from "~/components/ui/card";
import { RouteErrorBoundary } from "~/components/ui/error-boundary";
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
  deleteMessage,
  getOrCreateThread,
  getThreadMessages,
  getUserThreads,
  markMessagesAsRead,
  sendMessage,
  toggleThreadArchive,
} from "~/lib/services/messaging.server";
import { cn } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";

type LoaderData = {
  threads: MessageThreadWithParticipants[];
  currentThread?: MessageThreadWithParticipants;
  messages?: Message[];
  unreadCount: number;
  userRole: "patient" | "caregiver";
  userId: string;
  includeArchived: boolean;
};

const MESSAGES_ROUTE = "/dashboard/messages" as const;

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
  const includeArchived = url.searchParams.get("includeArchived") === "true";

  const userRole = toCareRole(user.role);

  const threads = await getUserThreads({
    userId: user.id,
    userRole,
    includeArchived,
  });

  let currentThread: MessageThreadWithParticipants | undefined;
  let messages: Message[] | undefined;
  let unreadCount = 0;

  if (relationshipId) {
    try {
      currentThread = await getOrCreateThread({
        relationshipId,
        userId: user.id,
      });

      // Capture unread count before marking as read
      unreadCount =
        userRole === "patient"
          ? currentThread.unreadCountPatient
          : currentThread.unreadCountCaregiver;

      messages = await getThreadMessages({
        threadId: currentThread.id,
        userId: user.id,
        limit: 100,
      });

      await markMessagesAsRead({
        threadId: currentThread.id,
        userId: user.id,
        userRole,
      });
    } catch (error) {
      console.error("Failed to load thread:", error);
    }
  } else if (threadId) {
    currentThread = threads.find((t) => t.id === threadId);
    if (currentThread) {
      unreadCount =
        userRole === "patient"
          ? currentThread.unreadCountPatient
          : currentThread.unreadCountCaregiver;

      messages = await getThreadMessages({
        threadId: currentThread.id,
        userId: user.id,
        limit: 100,
      });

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
    unreadCount,
    userRole,
    userId: user.id,
    includeArchived,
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

  if (actionType === "mark-read") {
    const threadId = formData.get("threadId");
    if (typeof threadId !== "string") {
      return data(
        { error: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }
    try {
      await markMessagesAsRead({
        threadId,
        userId: user.id,
        userRole: toCareRole(user.role),
      });
      return data({ status: "success" });
    } catch (error) {
      console.error("Failed to mark read:", error);
      return data(
        { status: "error", error: uiCopy.common.messages.pleaseTryAgain },
        { status: 400 },
      );
    }
  }

  if (actionType === "archive") {
    const threadId = formData.get("threadId");
    const archived = formData.get("archived") === "true";
    if (typeof threadId !== "string") {
      return data(
        { error: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }
    try {
      await toggleThreadArchive({
        threadId,
        userId: user.id,
        userRole: toCareRole(user.role),
        archived,
      });
      return data({ status: "success" });
    } catch (error) {
      console.error("Failed to archive thread:", error);
      return data(
        { status: "error", error: uiCopy.common.messages.pleaseTryAgain },
        { status: 400 },
      );
    }
  }

  if (actionType === "delete") {
    const messageId = formData.get("messageId");
    if (typeof messageId !== "string") {
      return data(
        { error: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }
    try {
      await deleteMessage({ messageId, userId: user.id });
      return data({ status: "success" });
    } catch (error) {
      console.error("Failed to delete message:", error);
      return data(
        { status: "error", error: uiCopy.common.messages.pleaseTryAgain },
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
    unreadCount,
    userRole,
    userId,
    includeArchived,
  } = loaderData;
  const t = useTranslations().dashboard.messages;
  const [searchParams, setSearchParams] = useSearchParams();
  const sendFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revalidator = useRevalidator();
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(includeArchived);

  // Poll for new messages every 20 s
  useMessagePolling();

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

  const handleThreadSelect = (threadId: string) => {
    setSearchParams({ threadId });
  };

  const handleBack = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete("threadId");
    newParams.delete("relationshipId");
    setSearchParams(newParams);
  };

  const handleToggleArchived = (show: boolean) => {
    setShowArchived(show);
    const newParams = new URLSearchParams(searchParams);
    if (show) {
      newParams.set("includeArchived", "true");
    } else {
      newParams.delete("includeArchived");
    }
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

      {threads.length === 0 && !showArchived ? (
        <EmptyThreads userRole={userRole} />
      ) : (
        <div className="grid gap-6 lg:h-[70svh] lg:grid-cols-[320px,1fr]">
          <ThreadListPanel
            threads={threads}
            currentThreadId={currentThread?.id}
            userRole={userRole}
            showArchived={showArchived}
            onToggleArchived={handleToggleArchived}
            onSelectThread={handleThreadSelect}
            hidden={!showThreadList}
          />

          {currentThread && initialMessages ? (
            <MessageThread
              thread={currentThread}
              messages={initialMessages}
              userRole={userRole}
              userId={userId}
              unreadCount={unreadCount}
              fetcher={sendFetcher}
              onBack={handleBack}
            />
          ) : (
            <Card className="hidden min-h-0 flex-col border-border/70 bg-background lg:flex">
              <CardContent className="flex min-h-0 flex-1 items-center justify-center">
                <SelectThreadPlaceholder />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary };
