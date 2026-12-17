import { and, desc, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { sha256Hex } from "~/lib/crypto/hash";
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

// Repeat the exact grant identity at the D1 read/write boundary; a new grant
// for the same people never inherits the prior conversation.
function activeGrant(
  thread:
    | Pick<MessageThread, "patientId" | "caregiverId" | "relationshipId">
    | typeof messageThreads,
  manage = false,
) {
  return sql`EXISTS(SELECT 1 FROM patient_caregivers g
    JOIN user p ON p.id=g.patient_id JOIN user c ON c.id=g.caregiver_id
    WHERE g.id=${thread.relationshipId} AND g.patient_id=${thread.patientId} AND g.caregiver_id=${thread.caregiverId}
      AND g.status='accepted' AND g.revoked_at IS NULL AND g.deleted_at IS NULL
      AND p.banned=0 AND c.banned=0 AND p.role='patient'
      AND c.role IN ('caregiver_support','caregiver_family_doctor','caregiver_oncologist')
      AND NOT (p.is_proxy=1 AND p.proxy_owner_id IS c.id)
      AND ${manage ? sql`g.role='manage' AND g.manage_confirmed_at IS NOT NULL AND g.manage_confirmed_by=g.patient_id` : sql`1`})`;
}

function threadScope(userId: string, userRole: "patient" | "caregiver") {
  if (userRole === "patient") return eq(messageThreads.patientId, userId);
  return and(
    eq(messageThreads.caregiverId, userId),
    activeGrant(messageThreads),
  );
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

  if (
    access.relationship?.id !== thread.relationshipId ||
    !access.capabilities[capability]
  ) {
    throw new Error("thread-access-denied");
  }

  return "caregiver" as const;
}

async function syncThreadUnreadCounts(threadId: string, now: Date) {
  // Calculate both badges in the update itself. A second request can otherwise
  // insert a message between a SELECT and an older count being written back.
  const remaining = (
    column: typeof messages.readByPatient | typeof messages.readByCaregiver,
  ) =>
    sql<number>`(SELECT count(*) FROM ${messages}
      WHERE ${messages.threadId} = ${threadId} AND ${messages.deletedAt} IS NULL AND ${column} = 0)`;
  await db
    .update(messageThreads)
    .set({
      unreadCountPatient: remaining(messages.readByPatient),
      unreadCountCaregiver: remaining(messages.readByCaregiver),
      updatedAt: now,
    })
    .where(eq(messageThreads.id, threadId));
}

async function syncThreadPreview(threadId: string, now: Date) {
  // Derive the latest presentation and both counts from the same commit.
  // No mutation is recorded if a retry sees already-reconciled state.
  await db.run(sql`
    WITH latest AS (
      SELECT created_at,
        CASE WHEN length(content)>100 THEN substr(content,1,100)||'...' ELSE content END AS preview
      FROM messages WHERE thread_id=${threadId} AND deleted_at IS NULL
      ORDER BY created_at DESC,id DESC LIMIT 1
    ), totals AS (
      SELECT coalesce(sum(read_by_patient=0),0) AS patient,coalesce(sum(read_by_caregiver=0),0) AS caregiver
      FROM messages WHERE thread_id=${threadId} AND deleted_at IS NULL
    )
    UPDATE message_threads SET
      last_message_at=(SELECT created_at FROM latest),
      last_message_preview=(SELECT preview FROM latest),
      unread_count_patient=(SELECT patient FROM totals),
      unread_count_caregiver=(SELECT caregiver FROM totals),
      updated_at=${Math.floor(now.getTime() / 1000)}
    WHERE id=${threadId} AND (
      last_message_at IS NOT (SELECT created_at FROM latest) OR
      last_message_preview IS NOT (SELECT preview FROM latest) OR
      unread_count_patient IS NOT (SELECT patient FROM totals) OR
      unread_count_caregiver IS NOT (SELECT caregiver FROM totals)
    )`);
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
    const isCaregiver = relationship.caregiverId === userId;
    if (isCaregiver) {
      const access = await resolvePatientWorkspaceAccessForActor(
        userId,
        relationship.patientId,
      );
      if (
        access.relationship?.id !== relationshipId ||
        !access.capabilities["message.write"]
      )
        throw new Error("thread-access-denied");
    }
    const guard = activeGrant({ ...relationship, relationshipId }, isCaregiver);
    await db.run(sql`INSERT INTO message_threads (id, patient_id, caregiver_id, relationship_id, created_at, updated_at)
      SELECT ${crypto.randomUUID()},${relationship.patientId},${relationship.caregiverId},${relationshipId},unixepoch(),unixepoch()
      WHERE ${guard} ON CONFLICT(relationship_id) DO NOTHING`);
    thread = await db.query.messageThreads.findFirst({
      where: eq(messageThreads.relationshipId, relationshipId),
    });

    if (!thread) {
      throw new Error("thread-create-failed");
    }
  }

  if (
    thread.patientId !== relationship.patientId ||
    thread.caregiverId !== relationship.caregiverId
  )
    throw new Error("thread-access-denied");
  await assertThreadAccess({ thread, userId });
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
  operationId,
}: {
  threadId: string;
  senderId: string;
  senderRole: "patient" | "caregiver";
  content: string;
  contentType?: string;
  operationId?: string;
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

  // Sanitize content
  const sanitizedContent = content.trim();
  if (!sanitizedContent) {
    throw new Error("content-required");
  }

  if (sanitizedContent.length > 10000) {
    throw new Error("content-too-long");
  }

  const now = new Date();
  // The primary key doubles as a durable receipt for this sender/thread operation.
  const messageId = operationId
    ? await sha256Hex(
        JSON.stringify([
          "message-operation:v1",
          senderId,
          threadId,
          operationId,
        ]),
      )
    : crypto.randomUUID();

  const timestamp = Math.floor(now.getTime() / 1000);
  const inserted = await db.get<{ id: string }>(sql`
    INSERT INTO messages (id,thread_id,sender_id,sender_role,content,content_type,read_by_patient,read_by_caregiver,
      read_by_patient_at,read_by_caregiver_at,created_at,updated_at)
    SELECT ${messageId},${threadId},${senderId},${senderRole},${sanitizedContent},${contentType},
      ${Number(senderRole === "patient")},${Number(senderRole === "caregiver")},
      ${senderRole === "patient" ? timestamp : null},${senderRole === "caregiver" ? timestamp : null},${timestamp},${timestamp}
    WHERE ${activeGrant(thread, senderRole === "caregiver")}
    ON CONFLICT(id) DO NOTHING RETURNING id`);
  if (!inserted && !operationId) throw new Error("thread-access-denied");

  const message: Message | undefined = inserted
    ? {
        id: messageId,
        threadId,
        senderId,
        senderRole,
        content: sanitizedContent,
        contentType,
        readByPatient: senderRole === "patient",
        readByCaregiver: senderRole === "caregiver",
        readByPatientAt:
          senderRole === "patient" ? new Date(timestamp * 1000) : null,
        readByCaregiverAt:
          senderRole === "caregiver" ? new Date(timestamp * 1000) : null,
        editedAt: null,
        deletedAt: null,
        metadata: null,
        createdAt: new Date(timestamp * 1000),
        updatedAt: new Date(timestamp * 1000),
      }
    : await db.query.messages.findFirst({
        where: and(
          eq(messages.id, messageId),
          eq(messages.threadId, threadId),
          eq(messages.senderId, senderId),
          activeGrant(thread, senderRole === "caregiver"),
        ),
      });

  if (!message) throw new Error("thread-access-denied");
  if (
    message.content !== sanitizedContent ||
    message.contentType !== contentType ||
    message.senderRole !== senderRole
  )
    throw new Error("message-operation-conflict");

  try {
    await syncThreadPreview(threadId, now);
  } catch {
    // A committed message remains acknowledged. A replay can also repair the projection.
    logger.warn(
      "Message saved; conversation projection could not be refreshed",
    );
  }

  try {
    if (!message.deletedAt)
      await queueMessageNotification({
        threadId,
        senderId,
        senderRole,
        messageId,
        messageCreatedAt: message.createdAt,
      });
  } catch {
    logger.warn("Secure message notification could not be queued");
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

  const actorRole = await assertThreadAccess({ thread, userId });

  // Fetch messages in chronological order (oldest first)
  const messageList = await db.query.messages.findMany({
    where: and(
      eq(messages.threadId, threadId),
      isNull(messages.deletedAt),
      actorRole === "caregiver" ? activeGrant(thread) : undefined,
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
  if (
    (await assertThreadAccess({
      thread,
      userId,
      capability: "message.write",
    })) !== userRole
  )
    throw new Error("thread-access-denied");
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
          userRole === "caregiver" ? activeGrant(thread, true) : undefined,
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
  const patient = alias(user, "patient");
  const caregiver = alias(user, "caregiver");
  const archived =
    userRole === "patient"
      ? messageThreads.archivedByPatient
      : messageThreads.archivedByCaregiver;

  return db
    .select({
      id: messageThreads.id,
      patientId: messageThreads.patientId,
      caregiverId: messageThreads.caregiverId,
      relationshipId: messageThreads.relationshipId,
      lastMessageAt: messageThreads.lastMessageAt,
      lastMessagePreview: messageThreads.lastMessagePreview,
      unreadCountPatient: messageThreads.unreadCountPatient,
      unreadCountCaregiver: messageThreads.unreadCountCaregiver,
      archivedByPatient: messageThreads.archivedByPatient,
      archivedByCaregiver: messageThreads.archivedByCaregiver,
      createdAt: messageThreads.createdAt,
      updatedAt: messageThreads.updatedAt,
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
    })
    .from(messageThreads)
    .innerJoin(patient, eq(messageThreads.patientId, patient.id))
    .innerJoin(caregiver, eq(messageThreads.caregiverId, caregiver.id))
    .where(
      and(
        threadScope(userId, userRole),
        includeArchived ? undefined : eq(archived, false),
      ),
    )
    .orderBy(desc(messageThreads.lastMessageAt), messageThreads.id);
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

  if (
    (await assertThreadAccess({
      thread,
      userId,
      capability: "message.write",
    })) !== userRole
  )
    throw new Error("thread-access-denied");
  const [changed] = await db
    .update(messageThreads)
    .set({
      ...(userRole === "patient"
        ? { archivedByPatient: archived }
        : { archivedByCaregiver: archived }),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(messageThreads.id, threadId),
        userRole === "caregiver" ? activeGrant(thread, true) : undefined,
      ),
    )
    .returning({ id: messageThreads.id });
  if (!changed) throw new Error("thread-access-denied");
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

  const actorRole = await assertThreadAccess({
    thread,
    userId,
    capability: "message.write",
  });

  // Only the sender can delete their message
  if (message.senderId !== userId) {
    throw new Error("message-delete-forbidden");
  }

  const now = new Date();

  const [changed] = await db
    .update(messages)
    .set({
      deletedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(messages.id, messageId),
        eq(messages.threadId, thread.id),
        actorRole === "caregiver" ? activeGrant(thread, true) : undefined,
      ),
    )
    .returning({ id: messages.id });
  if (!changed) throw new Error("thread-access-denied");

  await syncThreadUnreadCounts(message.threadId, now);
  await syncThreadPreview(message.threadId, now);
}

/**
 * Lightweight polling query — returns thread IDs updated since a given
 * timestamp and the total unread count, without loading participant profiles.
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
  const threads = await db
    .select({
      id: messageThreads.id,
      mutationVersion: messageThreads.mutationVersion,
      updatedAt: messageThreads.updatedAt,
      unreadCountPatient: messageThreads.unreadCountPatient,
      unreadCountCaregiver: messageThreads.unreadCountCaregiver,
      archivedByPatient: messageThreads.archivedByPatient,
      archivedByCaregiver: messageThreads.archivedByCaregiver,
    })
    .from(messageThreads)
    .where(threadScope(userId, userRole));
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

// Digest preferences have no timezone or weekday field. Use UTC, with
// Monday as the weekly boundary; collapse notices for the same thread/slot.
function nextMessageSlot(
  now: Date,
  frequency: "daily" | "weekly",
  digestTime: string,
) {
  const slot = new Date(now);
  slot.setUTCHours(
    Number(digestTime.slice(0, 2)),
    Number(digestTime.slice(3)),
    0,
    0,
  );
  if (slot <= now) slot.setUTCDate(slot.getUTCDate() + 1);
  if (frequency === "weekly")
    slot.setUTCDate(slot.getUTCDate() + ((8 - slot.getUTCDay()) % 7));
  return slot;
}

/**
 * Queue an email notification for a new message, respecting the
 * recipient's notification preferences.
 */
export async function queueMessageNotification({
  threadId,
  senderId,
  senderRole,
  messageId,
  messageCreatedAt,
}: {
  threadId: string;
  senderId: string;
  senderRole: "patient" | "caregiver";
  messageId?: string;
  messageCreatedAt?: Date;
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
  if (
    !prefs.enabled ||
    !prefs.categories.messages ||
    prefs.frequency === "never"
  )
    return;
  if (
    senderId !==
    (senderRole === "patient" ? thread.patientId : thread.caregiverId)
  )
    return;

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

  const digestTime = prefs.digestTime ?? "09:00";
  const scheduledAt =
    prefs.frequency === "immediate"
      ? null
      : nextMessageSlot(messageCreatedAt ?? now, prefs.frequency, digestTime);
  const id = scheduledAt
    ? await sha256Hex(
        JSON.stringify([
          "message-notice:v1",
          recipientUserId,
          threadId,
          thread.relationshipId,
          prefs.frequency,
          scheduledAt.toISOString(),
        ]),
      )
    : messageId
      ? await sha256Hex(
          JSON.stringify([
            "message-notice:individual:v1",
            recipientUserId,
            threadId,
            messageId,
          ]),
        )
      : crypto.randomUUID();
  await db
    .insert(emailNotifications)
    .values({
      id,
      recipientUserId,
      to: recipient.email,
      subject: messageSubject,
      template: "message_received",
      data: JSON.stringify({
        patientId: thread.patientId,
        grantId: thread.relationshipId,
        threadId,
        senderRole,
        frequency: prefs.frequency,
        digestTime,
        sentTime: now.toISOString(),
        messageUrl,
        language: requestedLanguage,
      }),
      priority: "normal",
      scheduledAt,
      status: "pending",
      retryCount: 0,
      lastError: null,
      createdAt: now,
      sentAt: null,
    })
    .onConflictDoNothing({ target: emailNotifications.id });
}
