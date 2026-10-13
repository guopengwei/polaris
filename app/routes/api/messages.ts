import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { toCareRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  deleteMessage,
  getOrCreateThread,
  getThreadMessages,
  getThreadUpdates,
  getUserThreads,
  markMessagesAsRead,
  sendMessage,
  toggleThreadArchive,
} from "~/lib/services/messaging.server";
import { requireUser } from "~/middlewares/auth-guard";

/**
 * Messaging API endpoints
 * - GET: List threads for user or get messages in a thread
 * - POST with action=send: Send a message
 * - POST with action=mark-read: Mark messages as read
 * - POST with action=archive: Archive/unarchive thread
 * - POST with action=delete: Delete a message
 */
export async function loader({
  request,
  context: _context,
}: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorsT = uiCopy.dashboard.messages.apiErrors;
  const url = new URL(request.url);
  const threadId = url.searchParams.get("threadId");
  const relationshipId = url.searchParams.get("relationshipId");

  // Lightweight polling endpoint
  if (url.searchParams.get("poll") === "true") {
    const since = url.searchParams.get("since");
    if (!since) {
      return data({ error: errorsT.invalidAction }, { status: 400 });
    }
    const userRole = toCareRole(user.role);
    try {
      const updates = await getThreadUpdates({
        userId: user.id,
        userRole,
        since: new Date(since),
      });
      return data(updates);
    } catch (error) {
      const message = resolveMessagingErrorMessage(
        error,
        uiCopy,
        errorsT.failedToGetThreads,
      );
      return data(
        { error: message },
        { status: resolveMessagingErrorStatus(error) },
      );
    }
  }

  // Get or create thread for a relationship
  if (relationshipId) {
    try {
      const thread = await getOrCreateThread({
        relationshipId,
        userId: user.id,
      });
      return data({ thread });
    } catch (error) {
      const message = resolveMessagingErrorMessage(
        error,
        uiCopy,
        errorsT.failedToGetThread,
      );
      return data(
        { error: message },
        { status: resolveMessagingErrorStatus(error) },
      );
    }
  }

  // Get messages in a thread
  if (threadId) {
    const limit = Number.parseInt(url.searchParams.get("limit") ?? "50", 10);
    const offset = Number.parseInt(url.searchParams.get("offset") ?? "0", 10);

    const beforeId = url.searchParams.get("beforeId");
    const beforeAt = url.searchParams.get("beforeAt");
    if (
      beforeId &&
      (!beforeAt || !Number.isFinite(new Date(Number(beforeAt)).getTime()))
    )
      return data({ error: errorsT.invalidAction }, { status: 400 });
    try {
      const threadMessages = await getThreadMessages({
        threadId,
        userId: user.id,
        limit,
        offset,
        before:
          beforeId && beforeAt
            ? { id: beforeId, createdAt: new Date(Number(beforeAt)) }
            : undefined,
        messageIds: url.searchParams.has("messageIds")
          ? url.searchParams.get("messageIds")!.split(",")
          : undefined,
      });
      if (url.searchParams.get("markRead") === "true") {
        try {
          await markMessagesAsRead({
            threadId,
            userId: user.id,
            userRole: toCareRole(user.role),
            messageIds: threadMessages.map((message) => message.id),
          });
        } catch (error) {
          if (
            !(error instanceof Error) ||
            error.message !== "thread-access-denied"
          )
            throw error;
        }
      }
      return data({ messages: threadMessages });
    } catch (error) {
      const message = resolveMessagingErrorMessage(
        error,
        uiCopy,
        errorsT.failedToGetMessages,
      );
      return data(
        { error: message },
        { status: resolveMessagingErrorStatus(error) },
      );
    }
  }

  // Get all threads for user
  const includeArchived = url.searchParams.get("includeArchived") === "true";
  const userRole = toCareRole(user.role);

  try {
    const threads = await getUserThreads({
      userId: user.id,
      userRole,
      includeArchived,
    });
    return data({ threads });
  } catch (error) {
    const message = resolveMessagingErrorMessage(
      error,
      uiCopy,
      errorsT.failedToGetThreads,
    );
    return data(
      { error: message },
      { status: resolveMessagingErrorStatus(error) },
    );
  }
}

export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorsT = uiCopy.dashboard.messages.apiErrors;

  const formData = await request.formData();
  const actionType = formData.get("action");

  if (actionType === "send") {
    const threadId = formData.get("threadId");
    const content = formData.get("content");
    const contentType = formData.get("contentType");

    if (typeof threadId !== "string" || typeof content !== "string") {
      return data(
        { error: errorsT.threadIdAndContentRequired },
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
        contentType:
          typeof contentType === "string" ? contentType : "text/markdown",
      });
      return data({ success: true, message });
    } catch (error) {
      return data(
        {
          error: resolveMessagingErrorMessage(
            error,
            uiCopy,
            errorsT.failedToSendMessage,
          ),
        },
        { status: resolveMessagingErrorStatus(error) },
      );
    }
  }

  if (actionType === "mark-read") {
    const threadId = formData.get("threadId");

    if (typeof threadId !== "string") {
      return data({ error: errorsT.threadIdRequired }, { status: 400 });
    }

    const userRole = toCareRole(user.role);

    try {
      await markMessagesAsRead({
        threadId,
        userId: user.id,
        userRole,
      });
      return data({ success: true });
    } catch (error) {
      const message = resolveMessagingErrorMessage(
        error,
        uiCopy,
        errorsT.failedToMarkRead,
      );
      return data(
        { error: message },
        { status: resolveMessagingErrorStatus(error) },
      );
    }
  }

  if (actionType === "archive") {
    const threadId = formData.get("threadId");
    const archived = formData.get("archived") === "true";

    if (typeof threadId !== "string") {
      return data({ error: errorsT.threadIdRequired }, { status: 400 });
    }

    const userRole = toCareRole(user.role);

    try {
      await toggleThreadArchive({
        threadId,
        userId: user.id,
        userRole,
        archived,
      });
      return data({ success: true });
    } catch (error) {
      const message = resolveMessagingErrorMessage(
        error,
        uiCopy,
        errorsT.failedToArchiveThread,
      );
      return data(
        { error: message },
        { status: resolveMessagingErrorStatus(error) },
      );
    }
  }

  if (actionType === "delete") {
    const messageId = formData.get("messageId");

    if (typeof messageId !== "string") {
      return data({ error: errorsT.messageIdRequired }, { status: 400 });
    }

    try {
      await deleteMessage({
        messageId,
        userId: user.id,
      });
      return data({ success: true });
    } catch (error) {
      const message = resolveMessagingErrorMessage(
        error,
        uiCopy,
        errorsT.failedToDeleteMessage,
      );
      return data(
        { error: message },
        { status: resolveMessagingErrorStatus(error) },
      );
    }
  }

  return data({ error: errorsT.invalidAction }, { status: 400 });
}

function resolveMessagingErrorMessage(
  error: unknown,
  uiCopy: ReturnType<typeof getMergedDictionary>,
  fallback: string,
) {
  if (!(error instanceof Error)) return fallback;

  if (
    error.message === "relationship-access-denied" ||
    error.message === "thread-access-denied" ||
    error.message === "message-delete-forbidden"
  ) {
    return uiCopy.common.messages.forbidden;
  }

  if (error.message === "content-required") {
    return uiCopy.dashboard.messages.apiErrors.contentRequired;
  }

  if (error.message === "content-too-long") {
    return uiCopy.dashboard.messages.apiErrors.contentTooLong;
  }

  return fallback;
}

function resolveMessagingErrorStatus(error: unknown) {
  if (
    error instanceof Error &&
    [
      "relationship-access-denied",
      "thread-access-denied",
      "message-delete-forbidden",
    ].includes(error.message)
  ) {
    return 403;
  }

  return 400;
}
