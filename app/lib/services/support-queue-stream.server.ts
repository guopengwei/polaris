import { and, asc, eq, gt, inArray, isNull } from "drizzle-orm";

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
    )
    .orderBy(asc(patientCaregivers.patientId), asc(patientCaregivers.id));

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
            )
            .orderBy(
              asc(patientAttentionEvents.patientId),
              asc(patientAttentionEvents.id),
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
                gt(messageThreads.unreadCountCaregiver, 0),
              ),
            )
            .orderBy(asc(messageThreads.patientId), asc(messageThreads.id)),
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
            )
            .orderBy(asc(todo.patientId), asc(todo.id)),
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
            )
            .orderBy(asc(documents.patientId), asc(documents.id)),
        ]);

  const snapshot = [
    `relationships=${joinCursorEntries(relationships, (relationship) =>
      [
        relationship.id,
        relationship.patientId,
        relationship.role,
        toTimestamp(relationship.updatedAt),
      ].join(":"),
    )}`,
    `attentionEvents=${joinCursorEntries(attentionEvents, (event) =>
      [
        event.id,
        event.patientId,
        event.reason,
        event.severity ?? "medium",
        toTimestamp(event.updatedAt),
      ].join(":"),
    )}`,
    `unreadThreads=${joinCursorEntries(unreadThreads, (thread) =>
      [
        thread.id,
        thread.patientId,
        Number(thread.unreadCountCaregiver ?? 0),
        toTimestamp(thread.lastMessageAt),
        toTimestamp(thread.updatedAt),
      ].join(":"),
    )}`,
    `openTodos=${joinCursorEntries(openTodos, (item) =>
      [
        item.id,
        item.patientId,
        toTimestamp(item.dueDate),
        toTimestamp(item.updatedAt),
      ].join(":"),
    )}`,
    `actionableDocuments=${joinCursorEntries(actionableDocuments, (document) =>
      [
        document.id,
        document.patientId,
        document.status,
        toTimestamp(document.updatedAt),
      ].join(":"),
    )}`,
  ].join(";");

  return {
    caregiverId,
    cursor: await hashCursor(snapshot),
  };
}

function toTimestamp(value: Date | null | undefined): number {
  return value instanceof Date ? value.getTime() : 0;
}

function joinCursorEntries<T>(
  rows: T[],
  serialize: (row: T) => string,
): string {
  return rows.map(serialize).join("|");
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
