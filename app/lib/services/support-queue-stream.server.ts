import { and, eq, inArray, isNull } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  documents,
  messageThreads,
  patientAttentionEvents,
  patientCaregivers,
  todo,
} from "~/lib/database/schema";

export type SupportQueueStreamState = {
  caregiverId: string;
  cursor: string;
};

export async function readSupportQueueStreamState(
  caregiverId: string,
): Promise<SupportQueueStreamState> {
  const relationships = await db
    .select({
      id: patientCaregivers.id,
      patientId: patientCaregivers.patientId,
      role: patientCaregivers.role,
      updatedAt: patientCaregivers.updatedAt,
    })
    .from(patientCaregivers)
    .where(
      and(
        eq(patientCaregivers.caregiverId, caregiverId),
        eq(patientCaregivers.status, "accepted"),
        isNull(patientCaregivers.deletedAt),
      ),
    );

  const patientIds = relationships.map(
    (relationship) => relationship.patientId,
  );

  const [attentionEvents, unreadThreads, openTodos, actionableDocuments] =
    patientIds.length === 0
      ? [[], [], [], []]
      : await Promise.all([
          db
            .select({
              id: patientAttentionEvents.id,
              patientId: patientAttentionEvents.patientId,
              reason: patientAttentionEvents.reason,
              severity: patientAttentionEvents.severity,
              updatedAt: patientAttentionEvents.updatedAt,
            })
            .from(patientAttentionEvents)
            .where(
              and(
                inArray(patientAttentionEvents.patientId, patientIds),
                eq(patientAttentionEvents.status, "open"),
              ),
            ),
          db
            .select({
              id: messageThreads.id,
              patientId: messageThreads.patientId,
              unreadCountCaregiver: messageThreads.unreadCountCaregiver,
              lastMessageAt: messageThreads.lastMessageAt,
              updatedAt: messageThreads.updatedAt,
            })
            .from(messageThreads)
            .where(
              and(
                eq(messageThreads.caregiverId, caregiverId),
                inArray(messageThreads.patientId, patientIds),
              ),
            ),
          db
            .select({
              id: todo.id,
              patientId: todo.patientId,
              dueDate: todo.dueDate,
              updatedAt: todo.updatedAt,
            })
            .from(todo)
            .where(
              and(
                inArray(todo.patientId, patientIds),
                eq(todo.completed, false),
                isNull(todo.deletedAt),
              ),
            ),
          db
            .select({
              id: documents.id,
              patientId: documents.patientId,
              status: documents.status,
              updatedAt: documents.updatedAt,
            })
            .from(documents)
            .where(
              and(
                inArray(documents.patientId, patientIds),
                inArray(documents.status, ["pending", "processing", "failed"]),
              ),
            ),
        ]);

  const snapshot = JSON.stringify({
    relationships: relationships
      .map((relationship) =>
        [
          relationship.id,
          relationship.patientId,
          relationship.role,
          toTimestamp(relationship.updatedAt),
        ].join(":"),
      )
      .sort(),
    attentionEvents: attentionEvents
      .map((event) =>
        [
          event.id,
          event.patientId,
          event.reason,
          event.severity ?? "medium",
          toTimestamp(event.updatedAt),
        ].join(":"),
      )
      .sort(),
    unreadThreads: unreadThreads
      .filter((thread) => Number(thread.unreadCountCaregiver ?? 0) > 0)
      .map((thread) =>
        [
          thread.id,
          thread.patientId,
          Number(thread.unreadCountCaregiver ?? 0),
          toTimestamp(thread.lastMessageAt),
          toTimestamp(thread.updatedAt),
        ].join(":"),
      )
      .sort(),
    openTodos: openTodos
      .map((item) =>
        [
          item.id,
          item.patientId,
          toTimestamp(item.dueDate),
          toTimestamp(item.updatedAt),
        ].join(":"),
      )
      .sort(),
    actionableDocuments: actionableDocuments
      .map((document) =>
        [
          document.id,
          document.patientId,
          document.status,
          toTimestamp(document.updatedAt),
        ].join(":"),
      )
      .sort(),
  });

  return {
    caregiverId,
    cursor: await hashCursor(snapshot),
  };
}

function toTimestamp(value: Date | null | undefined): number {
  return value instanceof Date ? value.getTime() : 0;
}

async function hashCursor(snapshot: string): Promise<string> {
  if (!crypto?.subtle) {
    return snapshot;
  }

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(snapshot),
  );

  return Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
}
