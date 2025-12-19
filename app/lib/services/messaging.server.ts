import { and, desc, eq, isNull, or } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  messages,
  messageThreads,
  patientCaregivers,
  user,
} from "~/lib/database/schema";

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
  };
  caregiver: {
    id: string;
    name: string;
    email: string;
  };
};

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
      isNull(patientCaregivers.deletedAt),
    ),
  });

  if (!relationship) {
    throw new Error("Relationship not found or not accepted.");
  }

  // Verify user is part of this relationship
  if (
    relationship.patientId !== userId &&
    relationship.caregiverId !== userId
  ) {
    throw new Error("You are not part of this relationship.");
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
      throw new Error("Failed to create message thread.");
    }
  }

  // Fetch participant details
  const [patient, caregiver] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, thread.patientId) }),
    db.query.user.findFirst({ where: eq(user.id, thread.caregiverId) }),
  ]);

  if (!patient || !caregiver) {
    throw new Error("Thread participants not found.");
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
    },
    caregiver: {
      id: caregiver.id,
      name: caregiver.name,
      email: caregiver.email,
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
    throw new Error("Thread not found.");
  }

  // Verify sender is part of the thread
  if (thread.patientId !== senderId && thread.caregiverId !== senderId) {
    throw new Error("You are not a participant in this thread.");
  }

  // Verify sender role matches
  const expectedRole = thread.patientId === senderId ? "patient" : "caregiver";
  if (senderRole !== expectedRole) {
    throw new Error("Sender role mismatch.");
  }

  // Sanitize content
  const sanitizedContent = content.trim();
  if (!sanitizedContent) {
    throw new Error("Message content cannot be empty.");
  }

  if (sanitizedContent.length > 10000) {
    throw new Error("Message content is too long (max 10000 characters).");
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

  // Update thread metadata
  const preview =
    sanitizedContent.length > 100
      ? `${sanitizedContent.substring(0, 100)}...`
      : sanitizedContent;

  await db
    .update(messageThreads)
    .set({
      lastMessageAt: now,
      lastMessagePreview: preview,
      unreadCountPatient:
        senderRole === "caregiver"
          ? thread.unreadCountPatient + 1
          : thread.unreadCountPatient,
      unreadCountCaregiver:
        senderRole === "patient"
          ? thread.unreadCountCaregiver + 1
          : thread.unreadCountCaregiver,
      updatedAt: now,
    })
    .where(eq(messageThreads.id, threadId));

  const message = await db.query.messages.findFirst({
    where: eq(messages.id, messageId),
  });

  if (!message) {
    throw new Error("Failed to create message.");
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
}: {
  threadId: string;
  userId: string;
  limit?: number;
  offset?: number;
}): Promise<Message[]> {
  // Verify thread exists and user has access
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, threadId),
  });

  if (!thread) {
    throw new Error("Thread not found.");
  }

  if (thread.patientId !== userId && thread.caregiverId !== userId) {
    throw new Error("You do not have access to this thread.");
  }

  // Fetch messages
  const messageList = await db.query.messages.findMany({
    where: and(eq(messages.threadId, threadId), isNull(messages.deletedAt)),
    orderBy: [desc(messages.createdAt)],
    limit,
    offset,
  });

  messageList.sort((a, b) => {
    const createdDiff = b.createdAt.getTime() - a.createdAt.getTime();
    if (createdDiff !== 0) {
      return createdDiff;
    }

    const updatedDiff = b.updatedAt.getTime() - a.updatedAt.getTime();
    if (updatedDiff !== 0) {
      return updatedDiff;
    }

    return b.id.localeCompare(a.id);
  });

  return messageList.map((msg) => ({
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
}: {
  threadId: string;
  userId: string;
  userRole: "patient" | "caregiver";
}): Promise<number> {
  // Verify thread exists and user has access
  const thread = await db.query.messageThreads.findFirst({
    where: eq(messageThreads.id, threadId),
  });

  if (!thread) {
    throw new Error("Thread not found.");
  }

  if (thread.patientId !== userId && thread.caregiverId !== userId) {
    throw new Error("You do not have access to this thread.");
  }

  const now = new Date();
  let markedCount = 0;

  // Update unread messages
  if (userRole === "patient") {
    // Get count of unread messages before marking
    const unreadMessages = await db.query.messages.findMany({
      where: and(
        eq(messages.threadId, threadId),
        eq(messages.readByPatient, false),
        isNull(messages.deletedAt),
      ),
    });
    markedCount = unreadMessages.length;

    if (markedCount > 0) {
      await db
        .update(messages)
        .set({
          readByPatient: true,
          readByPatientAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(messages.threadId, threadId),
            eq(messages.readByPatient, false),
            isNull(messages.deletedAt),
          ),
        );

      // Reset unread count
      await db
        .update(messageThreads)
        .set({
          unreadCountPatient: 0,
          updatedAt: now,
        })
        .where(eq(messageThreads.id, threadId));
    }
  } else {
    // Get count of unread messages before marking
    const unreadMessages = await db.query.messages.findMany({
      where: and(
        eq(messages.threadId, threadId),
        eq(messages.readByCaregiver, false),
        isNull(messages.deletedAt),
      ),
    });
    markedCount = unreadMessages.length;

    if (markedCount > 0) {
      await db
        .update(messages)
        .set({
          readByCaregiver: true,
          readByCaregiverAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(messages.threadId, threadId),
            eq(messages.readByCaregiver, false),
            isNull(messages.deletedAt),
          ),
        );

      // Reset unread count
      await db
        .update(messageThreads)
        .set({
          unreadCountCaregiver: 0,
          updatedAt: now,
        })
        .where(eq(messageThreads.id, threadId));
    }
  }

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
      throw new Error("Thread participant not found");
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
      },
      caregiver: {
        id: caregiver.id,
        name: caregiver.name,
        email: caregiver.email,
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
    throw new Error("Thread not found.");
  }

  if (thread.patientId !== userId && thread.caregiverId !== userId) {
    throw new Error("You do not have access to this thread.");
  }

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
    throw new Error("Message not found.");
  }

  // Only the sender can delete their message
  if (message.senderId !== userId) {
    throw new Error("You can only delete your own messages.");
  }

  const now = new Date();

  await db
    .update(messages)
    .set({
      deletedAt: now,
      updatedAt: now,
    })
    .where(eq(messages.id, messageId));
}
