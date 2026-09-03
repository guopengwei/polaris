import { and, count, eq, gt, isNull, max, sql, sum } from "drizzle-orm";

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
  const relationshipScope = and(
    eq(patientCaregivers.caregiverId, caregiverId),
    eq(patientCaregivers.status, "accepted"),
    isNull(patientCaregivers.deletedAt),
  );
  const [
    relationships,
    attentionEvents,
    unreadThreads,
    openTodos,
    actionableDocuments,
  ] = await Promise.all([
    db
      .select({
        count: count(patientCaregivers.id),
        updatedAt: max(patientCaregivers.updatedAt),
      })
      .from(patientCaregivers)
      .where(relationshipScope),
    db
      .select({
        count: count(patientAttentionEvents.id),
        updatedAt: max(patientAttentionEvents.updatedAt),
      })
      .from(patientAttentionEvents)
      .innerJoin(
        patientCaregivers,
        eq(patientCaregivers.patientId, patientAttentionEvents.patientId),
      )
      .where(and(relationshipScope, eq(patientAttentionEvents.status, "open"))),
    db
      .select({
        count: count(messageThreads.id),
        totalUnread: sum(messageThreads.unreadCountCaregiver),
        updatedAt: max(messageThreads.updatedAt),
      })
      .from(messageThreads)
      .where(
        and(
          eq(messageThreads.caregiverId, caregiverId),
          gt(messageThreads.unreadCountCaregiver, 0),
        ),
      ),
    db
      .select({ count: count(todo.id), updatedAt: max(todo.updatedAt) })
      .from(todo)
      .innerJoin(
        patientCaregivers,
        eq(patientCaregivers.patientId, todo.patientId),
      )
      .where(
        and(
          relationshipScope,
          eq(todo.completed, false),
          isNull(todo.deletedAt),
        ),
      ),
    db
      .select({
        count: count(documents.id),
        updatedAt: max(documents.updatedAt),
      })
      .from(documents)
      .innerJoin(
        patientCaregivers,
        eq(patientCaregivers.patientId, documents.patientId),
      )
      .where(
        and(
          relationshipScope,
          sql`${documents.status} in ('pending', 'processing', 'failed')`,
        ),
      ),
  ]);

  const snapshot = JSON.stringify({
    relationships: relationships[0] ?? null,
    attentionEvents: attentionEvents[0] ?? null,
    unreadThreads: unreadThreads[0] ?? null,
    openTodos: openTodos[0] ?? null,
    actionableDocuments: actionableDocuments[0] ?? null,
  });

  return {
    caregiverId,
    cursor: await hashCursor(snapshot),
  };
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
