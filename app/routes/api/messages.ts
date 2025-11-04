import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import {
  deleteMessage,
  getOrCreateThread,
  getThreadMessages,
  getUserThreads,
  markMessagesAsRead,
  sendMessage,
  toggleThreadArchive,
} from "~/lib/services/messaging.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export const middleware = [requireAuth];

/**
 * Messaging API endpoints
 * - GET: List threads for user or get messages in a thread
 * - POST with action=send: Send a message
 * - POST with action=mark-read: Mark messages as read
 * - POST with action=archive: Archive/unarchive thread
 * - POST with action=delete: Delete a message
 */
export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = requireUser();
  const url = new URL(request.url);
  const threadId = url.searchParams.get("threadId");
  const relationshipId = url.searchParams.get("relationshipId");

  // Get or create thread for a relationship
  if (relationshipId) {
    try {
      const thread = await getOrCreateThread({
        relationshipId,
        userId: user.id,
      });
      return data({ thread });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to get thread.";
      return data({ error: message }, { status: 400 });
    }
  }

  // Get messages in a thread
  if (threadId) {
    const limit = Number.parseInt(url.searchParams.get("limit") ?? "50", 10);
    const offset = Number.parseInt(url.searchParams.get("offset") ?? "0", 10);

    try {
      const threadMessages = await getThreadMessages({
        threadId,
        userId: user.id,
        limit,
        offset,
      });
      return data({ messages: threadMessages });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to get messages.";
      return data({ error: message }, { status: 400 });
    }
  }

  // Get all threads for user
  const includeArchived = url.searchParams.get("includeArchived") === "true";
  const userRole = user.role === "patient" ? "patient" : "caregiver";

  try {
    const threads = await getUserThreads({
      userId: user.id,
      userRole,
      includeArchived,
    });
    return data({ threads });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to get threads.";
    return data({ error: message }, { status: 400 });
  }
}

export async function action({ request }: ActionFunctionArgs) {
  const { user } = requireUser();
  const formData = await request.formData();
  const actionType = formData.get("action");

  if (actionType === "send") {
    const threadId = formData.get("threadId");
    const content = formData.get("content");
    const contentType = formData.get("contentType");

    if (typeof threadId !== "string" || typeof content !== "string") {
      return data(
        { error: "Thread ID and content are required." },
        { status: 400 },
      );
    }

    const senderRole = user.role === "patient" ? "patient" : "caregiver";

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
      const errorMessage =
        error instanceof Error ? error.message : "Failed to send message.";
      return data({ error: errorMessage }, { status: 400 });
    }
  }

  if (actionType === "mark-read") {
    const threadId = formData.get("threadId");

    if (typeof threadId !== "string") {
      return data({ error: "Thread ID is required." }, { status: 400 });
    }

    const userRole = user.role === "patient" ? "patient" : "caregiver";

    try {
      await markMessagesAsRead({
        threadId,
        userId: user.id,
        userRole,
      });
      return data({ success: true });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to mark messages as read.";
      return data({ error: message }, { status: 400 });
    }
  }

  if (actionType === "archive") {
    const threadId = formData.get("threadId");
    const archived = formData.get("archived") === "true";

    if (typeof threadId !== "string") {
      return data({ error: "Thread ID is required." }, { status: 400 });
    }

    const userRole = user.role === "patient" ? "patient" : "caregiver";

    try {
      await toggleThreadArchive({
        threadId,
        userId: user.id,
        userRole,
        archived,
      });
      return data({ success: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to archive thread.";
      return data({ error: message }, { status: 400 });
    }
  }

  if (actionType === "delete") {
    const messageId = formData.get("messageId");

    if (typeof messageId !== "string") {
      return data({ error: "Message ID is required." }, { status: 400 });
    }

    try {
      await deleteMessage({
        messageId,
        userId: user.id,
      });
      return data({ success: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete message.";
      return data({ error: message }, { status: 400 });
    }
  }

  return data({ error: "Invalid action." }, { status: 400 });
}
