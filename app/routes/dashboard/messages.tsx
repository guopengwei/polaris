import { eq } from "drizzle-orm";
import { useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  redirect,
  useFetcher,
  useRevalidator,
  useSearchParams,
} from "react-router";
import {
  EmptyThreads,
  SelectThreadPlaceholder,
} from "~/components/messaging/empty-states";
import { ConversationLayout } from "~/components/messaging/redesign/conversation-layout";
import { ConversationSidebar } from "~/components/messaging/redesign/conversation-sidebar";
import { ConversationView } from "~/components/messaging/redesign/conversation-view";
import { useMessagePolling } from "~/components/messaging/use-message-polling";
import { toCareRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { messages as messageRows, messageThreads } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { patientRoutes, supportRoutes, withQuery } from "~/lib/routes";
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
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import { requireUser } from "~/middlewares/auth-guard";

const logger = /* @__PURE__ */ createLogger("dashboard.messages");

export type MessagesLoaderData = {
  threads: MessageThreadWithParticipants[];
  currentThread?: MessageThreadWithParticipants;
  messages?: Message[];
  unreadCount: number;
  userRole: "patient" | "caregiver";
  userId: string;
  includeArchived: boolean;
  canonicalRoute?: string;
  canWriteMessages?: boolean;
};

const MESSAGES_ROUTE = "/dashboard/messages" as const;

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.messages?.breadcrumb);

export const handle = {
  breadcrumb: (t: (key: string) => string, loaderData?: MessagesLoaderData) => {
    const items: Array<{ label: string; to?: string }> = [];

    items.push({
      label: t("dashboard.messages.breadcrumb"),
      to: loaderData?.canonicalRoute ?? MESSAGES_ROUTE,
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
  const canonicalRoute =
    userRole === "patient"
      ? patientRoutes.messages()
      : supportRoutes.messages();
  const isAggregateAlias =
    url.pathname === patientRoutes.messages() ||
    url.pathname === supportRoutes.messages();
  if (isAggregateAlias && url.pathname !== canonicalRoute) {
    throw redirect(withQuery(canonicalRoute, url.searchParams));
  }

  const threads = await getUserThreads({
    userId: user.id,
    userRole,
    includeArchived,
  });

  let currentThread: MessageThreadWithParticipants | undefined;
  let messages: Message[] | undefined;
  let unreadCount = 0;

  currentThread = threads.find((thread) =>
    relationshipId
      ? thread.relationshipId === relationshipId
      : thread.id === threadId,
  );
  let canWriteMessages = userRole === "patient";
  if (relationshipId && !currentThread) {
    const relationship = await db.query.patientCaregivers.findFirst({
      where: (fields, operators) => operators.eq(fields.id, relationshipId),
    });
    if (relationship) {
      const access = await requirePatientWorkspaceCapability(
        request,
        relationship.patientId,
        "message.read",
      );
      if (access.capabilities["message.write"]) {
        try {
          currentThread = await getOrCreateThread({
            relationshipId,
            userId: user.id,
          });
        } catch (error) {
          logger.error("Failed to load thread", undefined, error);
        }
      }
    }
  }
  if (currentThread) {
    if (userRole === "caregiver") {
      const access = await requirePatientWorkspaceCapability(
        request,
        currentThread.patientId,
        "message.read",
      );
      canWriteMessages =
        access.capabilities["message.write"] &&
        access.relationship?.id === currentThread.relationshipId;
    }
    unreadCount =
      userRole === "patient"
        ? currentThread.unreadCountPatient
        : currentThread.unreadCountCaregiver;
    messages = await getThreadMessages({
      threadId: currentThread.id,
      userId: user.id,
      limit: 100,
    });
    if (canWriteMessages) {
      const marked = await markMessagesAsRead({
        threadId: currentThread.id,
        userId: user.id,
        userRole,
        messageIds: messages.map((message) => message.id),
      });
      const key =
        userRole === "patient" ? "unreadCountPatient" : "unreadCountCaregiver";
      currentThread[key] = Math.max(0, unreadCount - marked);
    }
  }

  return data<MessagesLoaderData>({
    threads,
    currentThread,
    messages,
    unreadCount,
    userRole,
    userId: user.id,
    includeArchived,
    canonicalRoute,
    canWriteMessages,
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
  const targetPatientId = await resolveMessageTargetPatientId(formData);
  if (targetPatientId) {
    await requirePatientWorkspaceCapability(
      request,
      targetPatientId,
      "message.write",
    );
  }

  if (actionType === "send") {
    const threadId = formData.get("threadId");
    const content = formData.get("content");
    const operationId = formData.get("operationId");

    if (
      typeof threadId !== "string" ||
      typeof content !== "string" ||
      typeof operationId !== "string" ||
      !operationId ||
      operationId.length > 128
    ) {
      return data(
        { error: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }

    const senderRole = toCareRole(user.role);

    try {
      const message = await sendMessage({
        threadId,
        senderId: user.id,
        senderRole,
        content,
      });
      return data({
        status: "success",
        threadId,
        operationId,
        messageId: message.id,
      });
    } catch (error) {
      logger.error("Failed to send message", undefined, error);
      return data(
        {
          status: "error",
          threadId,
          operationId,
          error: uiCopy.dashboard.messages.toasts.sendFailed,
        },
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
      logger.error("Failed to mark read", undefined, error);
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
      logger.error("Failed to archive thread", undefined, error);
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
      logger.error("Failed to delete message", undefined, error);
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
  loaderData: MessagesLoaderData;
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
  const [searchParams, setSearchParams] = useSearchParams();
  const sendFetcher = useFetcher({
    key: JSON.stringify(["chat-send", userId, currentThread?.id]),
  });
  const revalidator = useRevalidator();
  const [showArchived, setShowArchived] = useState(includeArchived);

  // Poll for new messages every 20 s
  useMessagePolling();

  const handleThreadSelect = (threadId: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("threadId", threadId);
    nextParams.delete("relationshipId");
    setSearchParams(nextParams);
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

  return (
    <>
      {threads.length === 0 && !showArchived ? (
        <EmptyThreads userRole={userRole} />
      ) : (
        <ConversationLayout
          isSidebarOpen={!currentThread}
          sidebar={
            <ConversationSidebar
              threads={threads}
              selectedThreadId={currentThread?.id}
              userRole={userRole}
              showArchived={showArchived}
              onToggleArchived={handleToggleArchived}
              onSelectThread={handleThreadSelect}
            />
          }
        >
          {currentThread && initialMessages ? (
            <ConversationView
              key={JSON.stringify([userId, currentThread.id])}
              thread={currentThread}
              messages={initialMessages}
              userRole={userRole}
              userId={userId}
              unreadCount={unreadCount}
              fetcher={sendFetcher}
              onReadPage={() => void revalidator.revalidate()}
              onBack={handleBack}
              canWrite={loaderData.canWriteMessages !== false}
            />
          ) : (
            <div className="hidden h-full flex-col items-center justify-center bg-muted/5 text-center lg:flex">
              <SelectThreadPlaceholder />
            </div>
          )}
        </ConversationLayout>
      )}
    </>
  );
}

async function resolveMessageTargetPatientId(formData: FormData) {
  const threadId = formData.get("threadId");
  if (typeof threadId === "string") {
    const thread = await db.query.messageThreads.findFirst({
      where: eq(messageThreads.id, threadId),
    });
    return thread?.patientId ?? null;
  }

  const messageId = formData.get("messageId");
  if (typeof messageId !== "string") return null;
  const message = await db.query.messages.findFirst({
    where: eq(messageRows.id, messageId),
  });
  if (!message) return null;
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, message.threadId),
  });
  return thread?.patientId ?? null;
}
