import { and, desc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  emailNotifications,
  messages,
  messageThreads,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  getNotificationPreferencesForUser,
  resolveNotificationRecipientUser,
} from "~/lib/services/email-notifications.server";
import {
  type PatientWorkspaceCapability,
  resolvePatientWorkspaceAccessForActor,
} from "~/lib/services/patient-workspace-access.server";

const logger = /* @__PURE__ */ createLogger("messaging");

export type MessageThread = {
  id: string;
  patientId: string;
  caregiverId: string;
  relationshipId: string;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  unreadCountPatient: number;
  unreadCountCaregiver: number;
  archivedByPatient: boolean;
  archivedByCaregiver: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type Message = {
  id: string;
  threadId: string;
  senderId: string;
  senderRole: "patient" | "caregiver";
  content: string;
  contentType: string;
  readByPatient: boolean;
  readByCaregiver: boolean;
  readByPatientAt: Date | null;
  readByCaregiverAt: Date | null;
  editedAt: Date | null;
  deletedAt: Date | null;
  metadata: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type MessageThreadWithParticipants = MessageThread & {
  patient: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  caregiver: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
};

function buildMessagePreview(content: string): string {
  return content.length > 100 ? `${content.substring(0, 100)}...` : content;
}

async function getActiveCaregiverRelationshipIds(caregiverId: string) {
  const relationships = await db.query.patientCaregivers.findMany({
    where: and(
      eq(patientCaregivers.caregiverId, caregiverId),
      eq(patientCaregivers.status, "accepted"),
      isNull(patientCaregivers.revokedAt),
      isNull(patientCaregivers.deletedAt),
    ),
    columns: { id: true },
  });

  return relationships.map((relationship) => relationship.id);
}

async function assertThreadAccess({
  thread,
  userId,
  capability = "message.read",
}: {
  thread: typeof messageThreads.$inferSelect;
  userId: string;
  capability?: PatientWorkspaceCapability;
}) {
  if (thread.patientId !== userId && thread.caregiverId !== userId) {
    throw new Error("thread-access-denied");
  }

  if (thread.caregiverId !== userId) {
    return "patient" as const;
  }

  const access = await resolvePatientWorkspaceAccessForActor(
    userId,
    thread.patientId,
  );

  if (!access.capabilities[capability]) {
    throw new Error("thread-access-denied");
  }

  return "caregiver" as const;
}

async function syncThreadUnreadCounts(threadId: string, now: Date) {
  const [counts] = await db
    .select({
      unreadCountPatient: sql<number>`coalesce(sum(case when ${messages.deletedAt} is null and ${messages.readByPatient} = 0 then 1 else 0 end), 0)`,
      unreadCountCaregiver: sql<number>`coalesce(sum(case when ${messages.deletedAt} is null and ${messages.readByCaregiver} = 0 then 1 else 0 end), 0)`,
    })
    .from(messages)
    .where(eq(messages.threadId, threadId));

  await db
    .update(messageThreads)
    .set({
      unreadCountPatient: Number(counts?.unreadCountPatient ?? 0),
      unreadCountCaregiver: Number(counts?.unreadCountCaregiver ?? 0),
      updatedAt: now,
    })
    .where(eq(messageThreads.id, threadId));
}

async function syncThreadPreview(threadId: string, now: Date) {
  const latestMessage = await db.query.messages.findFirst({
    where: and(eq(messages.threadId, threadId), isNull(messages.deletedAt)),
    orderBy: [desc(messages.createdAt), desc(messages.updatedAt)],
  });

  await db
    .update(messageThreads)
    .set({
      lastMessageAt: latestMessage?.createdAt ?? null,
      lastMessagePreview: latestMessage
        ? buildMessagePreview(latestMessage.content)
        : null,
      updatedAt: now,
    })
    .where(eq(messageThreads.id, threadId));
}

/**
 * Get or create a message thread for a patient-caregiver relationship.
 * Validates that the relationship exists and is accepted.
 */
export async function getOrCreateThread({
  relationshipId,
  userId,
}: {
  relationshipId: string;
  userId: string;
}): Promise<MessageThreadWithParticipants> {
  // Verify the relationship exists and is accepted
  const relationship = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.id, relationshipId),
      eq(patientCaregivers.status, "accepted"),
      isNull(patientCaregivers.revokedAt),
      isNull(patientCaregivers.deletedAt),
    ),
  });

  if (!relationship) {
    throw new Error("relationship-not-found");
  }

  // Verify user is part of this relationship
  if (
    relationship.patientId !== userId &&
    relationship.caregiverId !== userId
  ) {
    throw new Error("relationship-access-denied");
  }

  // Check if thread already exists
  let thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.relationshipId, relationshipId),
  });

  // Create thread if it doesn't exist
  if (!thread) {
    const now = new Date();
    const threadId = crypto.randomUUID();

    await db.insert(messageThreads).values({
      id: threadId,
      patientId: relationship.patientId,
      caregiverId: relationship.caregiverId,
      relationshipId,
      lastMessageAt: null,
      lastMessagePreview: null,
      unreadCountPatient: 0,
      unreadCountCaregiver: 0,
      archivedByPatient: false,
      archivedByCaregiver: false,
      createdAt: now,
      updatedAt: now,
    });

    thread = await db.query.messageThreads.findFirst({
      where: eq(messageThreads.id, threadId),
    });

    if (!thread) {
      throw new Error("thread-create-failed");
    }
  }

  // Fetch participant details
  const [patient, caregiver] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, thread.patientId) }),
    db.query.user.findFirst({ where: eq(user.id, thread.caregiverId) }),
  ]);

  if (!patient || !caregiver) {
    throw new Error("thread-participants-not-found");
  }

  return {
    id: thread.id,
    patientId: thread.patientId,
    caregiverId: thread.caregiverId,
    relationshipId: thread.relationshipId,
    lastMessageAt: thread.lastMessageAt,
    lastMessagePreview: thread.lastMessagePreview,
    unreadCountPatient: thread.unreadCountPatient,
    unreadCountCaregiver: thread.unreadCountCaregiver,
    archivedByPatient: thread.archivedByPatient,
    archivedByCaregiver: thread.archivedByCaregiver,
    createdAt: thread.createdAt,
    updatedAt: thread.updatedAt,
    patient: {
      id: patient.id,
      name: patient.name,
      email: patient.email,
      image: patient.image,
    },
    caregiver: {
      id: caregiver.id,
      name: caregiver.name,
      email: caregiver.email,
      image: caregiver.image,
    },
  };
}

/**
 * Send a message in a thread.
 */
export async function sendMessage({
  threadId,
  senderId,
  senderRole,
  content,
  contentType = "text/markdown",
}: {
  threadId: string;
  senderId: string;
  senderRole: "patient" | "caregiver";
  content: string;
  contentType?: string;
}): Promise<Message> {
  // Verify thread exists
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, threadId),
  });

  if (!thread) {
    throw new Error("thread-not-found");
  }

  const expectedRole = await assertThreadAccess({
    thread,
    userId: senderId,
    capability: "message.write",
  });
  if (senderRole !== expectedRole) {
    throw new Error("sender-role-mismatch");
  }

  const activeRelationship = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.id, thread.relationshipId),
      eq(patientCaregivers.status, "accepted"),
      isNull(patientCaregivers.revokedAt),
      isNull(patientCaregivers.deletedAt),
    ),
    columns: { id: true },
  });

  if (!activeRelationship) {
    throw new Error("thread-access-denied");
  }

  // Sanitize content
  const sanitizedContent = content.trim();
  if (!sanitizedContent) {
    throw new Error("content-required");
  }

  if (sanitizedContent.length > 10000) {
    throw new Error("content-too-long");
  }

  const now = new Date();
  const messageId = crypto.randomUUID();

  // Insert message
  await db.insert(messages).values({
    id: messageId,
    threadId,
    senderId,
    senderRole,
    content: sanitizedContent,
    contentType,
    readByPatient: senderRole === "patient",
    readByCaregiver: senderRole === "caregiver",
    readByPatientAt: senderRole === "patient" ? now : null,
    readByCaregiverAt: senderRole === "caregiver" ? now : null,
    editedAt: null,
    deletedAt: null,
    metadata: null,
    createdAt: now,
    updatedAt: now,
  });

  await syncThreadUnreadCounts(threadId, now);
  await syncThreadPreview(threadId, now);

  // Await the durable notification insert so the Worker cannot terminate the
  // task after the response. Notification failure does not roll back a message
  // that was already stored.
  try {
    await queueMessageNotification({
      threadId,
      senderId,
      senderRole,
    });
  } catch (_error) {
    logger.warn("Secure message notification could not be queued");
  }

  const message = await db.query.messages.findFirst({
    where: eq(messages.id, messageId),
  });

  if (!message) {
    throw new Error("message-create-failed");
  }

  return {
    id: message.id,
    threadId: message.threadId,
    senderId: message.senderId,
    senderRole: message.senderRole as "patient" | "caregiver",
    content: message.content,
    contentType: message.contentType,
    readByPatient: message.readByPatient,
    readByCaregiver: message.readByCaregiver,
    readByPatientAt: message.readByPatientAt,
    readByCaregiverAt: message.readByCaregiverAt,
    editedAt: message.editedAt,
    deletedAt: message.deletedAt,
    metadata: message.metadata,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
}

/**
 * Get messages in a thread with pagination.
 */
export async function getThreadMessages({
  threadId,
  userId,
  limit = 50,
  offset = 0,
  before,
  messageIds,
}: {
  threadId: string;
  userId: string;
  limit?: number;
  offset?: number;
  before?: { createdAt: Date; id: string };
  messageIds?: string[];
}): Promise<Message[]> {
  // Verify thread exists and user has access
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, threadId),
  });

  if (!thread) {
    throw new Error("thread-not-found");
  }

  await assertThreadAccess({ thread, userId });

  // Fetch messages in chronological order (oldest first)
  const messageList = await db.query.messages.findMany({
    where: and(
      eq(messages.threadId, threadId),
      isNull(messages.deletedAt),
      messageIds ? inArray(messages.id, messageIds.slice(0, 75)) : undefined,
      before
        ? or(
            lt(messages.createdAt, before.createdAt),
            and(
              eq(messages.createdAt, before.createdAt),
              lt(messages.id, before.id),
            ),
          )
        : undefined,
    ),
    orderBy: [desc(messages.createdAt), desc(messages.id)],
    limit: Number.isFinite(limit) ? Math.max(1, Math.min(100, limit)) : 50,
    offset: Number.isFinite(offset) ? Math.max(0, offset) : 0,
  });

  return messageList.reverse().map((msg) => ({
    id: msg.id,
    threadId: msg.threadId,
    senderId: msg.senderId,
    senderRole: msg.senderRole as "patient" | "caregiver",
    content: msg.content,
    contentType: msg.contentType,
    readByPatient: msg.readByPatient,
    readByCaregiver: msg.readByCaregiver,
    readByPatientAt: msg.readByPatientAt,
    readByCaregiverAt: msg.readByCaregiverAt,
    editedAt: msg.editedAt,
    deletedAt: msg.deletedAt,
    metadata: msg.metadata,
    createdAt: msg.createdAt,
    updatedAt: msg.updatedAt,
  }));
}

/**
 * Mark messages as read by a user.
 */
export async function markMessagesAsRead({
  threadId,
  userId,
  userRole,
  messageIds,
}: {
  threadId: string;
  userId: string;
  userRole: "patient" | "caregiver";
  messageIds?: string[];
}): Promise<number> {
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, threadId),
  });
  if (!thread) throw new Error("thread-not-found");
  await assertThreadAccess({ thread, userId, capability: "message.write" });
  const now = new Date();
  const unreadColumn =
    userRole === "patient" ? messages.readByPatient : messages.readByCaregiver;
  const ids =
    messageIds ??
    (
      await db
        .select({ id: messages.id })
        .from(messages)
        .where(
          and(
            eq(messages.threadId, threadId),
            eq(unreadColumn, false),
            isNull(messages.deletedAt),
          ),
        )
    ).map((row) => row.id);
  let markedCount = 0;
  for (let offset = 0; offset < ids.length; offset += 75) {
    const changed = await db
      .update(messages)
      .set(
        userRole === "patient"
          ? { readByPatient: true, readByPatientAt: now, updatedAt: now }
          : { readByCaregiver: true, readByCaregiverAt: now, updatedAt: now },
      )
      .where(
        and(
          eq(messages.threadId, threadId),
          eq(unreadColumn, false),
          isNull(messages.deletedAt),
          inArray(messages.id, ids.slice(offset, offset + 75)),
        ),
      )
      .returning({ id: messages.id });
    markedCount += changed.length;
  }
  if (markedCount) await syncThreadUnreadCounts(threadId, now);
  return markedCount;
}

/**
 * Get all threads for a user.
 */
export async function getUserThreads({
  userId,
  userRole,
  includeArchived = false,
}: {
  userId: string;
  userRole: "patient" | "caregiver";
  includeArchived?: boolean;
}): Promise<MessageThreadWithParticipants[]> {
  const conditions = [
    userRole === "patient"
      ? eq(messageThreads.patientId, userId)
      : eq(messageThreads.caregiverId, userId),
  ];

  if (userRole === "caregiver") {
    const relationshipIds = await getActiveCaregiverRelationshipIds(userId);
    if (relationshipIds.length === 0) {
      return [];
    }

    conditions.push(inArray(messageThreads.relationshipId, relationshipIds));
  }

  if (!includeArchived) {
    conditions.push(
      userRole === "patient"
        ? eq(messageThreads.archivedByPatient, false)
        : eq(messageThreads.archivedByCaregiver, false),
    );
  }

  const threadList = await db.query.messageThreads.findMany({
    where: and(...conditions),
    orderBy: [desc(messageThreads.lastMessageAt)],
  });

  // Fetch all unique user IDs
  const patientIds = [...new Set(threadList.map((t) => t.patientId))];
  const caregiverIds = [...new Set(threadList.map((t) => t.caregiverId))];

  const [patients, caregivers] = await Promise.all([
    patientIds.length === 0
      ? Promise.resolve([])
      : db.query.user.findMany({
          where:
            patientIds.length === 1 && patientIds[0]
              ? eq(user.id, patientIds[0])
              : or(...patientIds.map((id) => eq(user.id, id))),
        }),
    caregiverIds.length === 0
      ? Promise.resolve([])
      : db.query.user.findMany({
          where:
            caregiverIds.length === 1 && caregiverIds[0]
              ? eq(user.id, caregiverIds[0])
              : or(...caregiverIds.map((id) => eq(user.id, id))),
        }),
  ]);

  const patientMap = new Map(patients.map((p) => [p.id, p]));
  const caregiverMap = new Map(caregivers.map((c) => [c.id, c]));

  return threadList.map((thread) => {
    const patient = patientMap.get(thread.patientId);
    const caregiver = caregiverMap.get(thread.caregiverId);

    if (!patient || !caregiver) {
      throw new Error("thread-participants-not-found");
    }

    return {
      id: thread.id,
      patientId: thread.patientId,
      caregiverId: thread.caregiverId,
      relationshipId: thread.relationshipId,
      lastMessageAt: thread.lastMessageAt,
      lastMessagePreview: thread.lastMessagePreview,
      unreadCountPatient: thread.unreadCountPatient,
      unreadCountCaregiver: thread.unreadCountCaregiver,
      archivedByPatient: thread.archivedByPatient,
      archivedByCaregiver: thread.archivedByCaregiver,
      createdAt: thread.createdAt,
      updatedAt: thread.updatedAt,
      patient: {
        id: patient.id,
        name: patient.name,
        email: patient.email,
        image: patient.image,
      },
      caregiver: {
        id: caregiver.id,
        name: caregiver.name,
        email: caregiver.email,
        image: caregiver.image,
      },
    };
  });
}

/**
 * Archive or unarchive a thread.
 */
export async function toggleThreadArchive({
  threadId,
  userId,
  userRole,
  archived,
}: {
  threadId: string;
  userId: string;
  userRole: "patient" | "caregiver";
  archived: boolean;
}): Promise<void> {
  // Verify thread exists and user has access
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, threadId),
  });

  if (!thread) {
    throw new Error("thread-not-found");
  }

  await assertThreadAccess({
    thread,
    userId,
    capability: "message.write",
  });

  const now = new Date();

  if (userRole === "patient") {
    await db
      .update(messageThreads)
      .set({
        archivedByPatient: archived,
        updatedAt: now,
      })
      .where(eq(messageThreads.id, threadId));
  } else {
    await db
      .update(messageThreads)
      .set({
        archivedByCaregiver: archived,
        updatedAt: now,
      })
      .where(eq(messageThreads.id, threadId));
  }
}

/**
 * Delete a message (soft delete).
 */
export async function deleteMessage({
  messageId,
  userId,
}: {
  messageId: string;
  userId: string;
}): Promise<void> {
  const message = await db.query.messages.findFirst({
    where: eq(messages.id, messageId),
  });

  if (!message) {
    throw new Error("message-not-found");
  }

  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, message.threadId),
  });

  if (!thread) {
    throw new Error("thread-not-found");
  }

  await assertThreadAccess({
    thread,
    userId,
    capability: "message.write",
  });

  // Only the sender can delete their message
  if (message.senderId !== userId) {
    throw new Error("message-delete-forbidden");
  }

  const now = new Date();

  await db
    .update(messages)
    .set({
      deletedAt: now,
      updatedAt: now,
    })
    .where(eq(messages.id, messageId));

  await syncThreadUnreadCounts(message.threadId, now);
  await syncThreadPreview(message.threadId, now);
}

/**
 * Lightweight polling query — returns thread IDs updated since a given
 * timestamp and the total unread count. Hits only `messageThreads` (no
 * participant joins) so it's cheap to call every 20 s.
 */
export async function getThreadUpdates({
  userId,
  userRole,
  since,
  cursor,
}: {
  userId: string;
  userRole: "patient" | "caregiver";
  since?: Date;
  cursor?: number;
}): Promise<{
  updatedThreadIds: string[];
  totalUnread: number;
  cursor: number;
}> {
  const relationshipIds =
    userRole === "caregiver"
      ? await getActiveCaregiverRelationshipIds(userId)
      : null;
  if (relationshipIds?.length === 0)
    return { updatedThreadIds: [], totalUnread: 0, cursor: cursor ?? 0 };
  const threads = await db.query.messageThreads.findMany({
    where: and(
      eq(
        userRole === "patient"
          ? messageThreads.patientId
          : messageThreads.caregiverId,
        userId,
      ),
      relationshipIds
        ? inArray(messageThreads.relationshipId, relationshipIds)
        : undefined,
    ),
    columns: {
      id: true,
      mutationVersion: true,
      updatedAt: true,
      unreadCountPatient: true,
      unreadCountCaregiver: true,
      archivedByPatient: true,
      archivedByCaregiver: true,
    },
  });
  return {
    updatedThreadIds: threads
      .filter((t) =>
        cursor !== undefined
          ? t.mutationVersion > cursor
          : t.updatedAt > (since ?? new Date(0)),
      )
      .map((t) => t.id),
    totalUnread: threads.reduce(
      (total, t) =>
        total +
        (userRole === "patient"
          ? t.archivedByPatient
            ? 0
            : t.unreadCountPatient
          : t.archivedByCaregiver
            ? 0
            : t.unreadCountCaregiver),
      0,
    ),
    cursor: Math.max(cursor ?? 0, ...threads.map((t) => t.mutationVersion)),
  };
}

/**
 * Queue an email notification for a new message, respecting the
 * recipient's notification preferences.
 */
export async function queueMessageNotification({
  threadId,
  senderId,
  senderRole,
}: {
  threadId: string;
  senderId: string;
  senderRole: "patient" | "caregiver";
}): Promise<void> {
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, threadId),
  });
  if (!thread) return;

  const recipientId =
    senderRole === "patient" ? thread.caregiverId : thread.patientId;

  const resolvedRecipient =
    senderRole === "caregiver"
      ? await resolveNotificationRecipientUser(thread.patientId)
      : null;

  const recipientUserId = resolvedRecipient?.userId ?? recipientId;
  const prefs = await getNotificationPreferencesForUser(recipientUserId);
  if (!prefs.enabled || !prefs.categories.messages) return;

  const sender = await db.query.user.findFirst({
    where: eq(user.id, senderId),
  });
  if (!sender) return;

  const recipient =
    resolvedRecipient ??
    (await db.query.user.findFirst({
      where: eq(user.id, recipientUserId),
    }));
  if (!recipient) return;

  const now = new Date();
  const messageUrl = `/dashboard/messages?threadId=${threadId}`;
  const requestedLanguage = recipient.preferredLanguage ?? "en";
  const messageLanguage = resolveLanguagePreference(
    requestedLanguage,
    "stored",
  ).effectiveLanguage;
  const messageSubject =
    getMergedDictionary(messageLanguage).emails.templates.message_received
      .subject;

  await db.insert(emailNotifications).values({
    id: crypto.randomUUID(),
    recipientUserId,
    to: recipient.email,
    subject: messageSubject,
    template: "message_received",
    data: JSON.stringify({
      patientId: thread.patientId,
      sentTime: now.toISOString(),
      messageUrl,
      language: requestedLanguage,
    }),
    priority: "normal",
    scheduledAt: null,
    status: "pending",
    retryCount: 0,
    lastError: null,
    createdAt: now,
    sentAt: null,
  });
}
