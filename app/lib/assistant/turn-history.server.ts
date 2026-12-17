import type { UIMessage } from "ai";
import { and, eq, inArray } from "drizzle-orm";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import { assistantMessages } from "~/lib/database/schema";
import { storedTurnResponse } from "./turn-stream.server";

type Message = typeof assistantMessages.$inferSelect;

// Allow long responses and interrupted writes to settle without replaying the
// provider. A never-finished claim can eventually be shown as incomplete.
const OPERATION_PENDING_MAX_AGE_MS = 30 * 60_000;

function parseMetadata(row: Message): Record<string, unknown> {
  try {
    return JSON.parse(row.metadata ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export function turnMetadata(row: Message) {
  const metadata = parseMetadata(row);
  const operationId =
    typeof metadata.operationId === "string" ? metadata.operationId : undefined;
  if (row.role !== "assistant") return { operationId };
  const complete =
    metadata.type === "welcome" ||
    metadata.safetyStatus === "escalated" ||
    (metadata.finishReason === "stop" &&
      metadata.safetyStatus !== "incomplete");
  return {
    operationId,
    responseState:
      complete && row.content.trim()
        ? ("complete" as const)
        : ("incomplete" as const),
  };
}

// A user line without its paired, complete reply is not model history.
export function completedHistory<
  T extends {
    id: string;
    role: UIMessage["role"];
    content: string;
    responseState?: string;
    operationId?: string;
  },
>(messages: T[]): UIMessage[] {
  const completed = new Set(
    messages
      .filter(
        (row) => row.role === "assistant" && row.responseState === "complete",
      )
      .map((row) => row.operationId),
  );
  return messages
    .filter((row, index) => {
      if (row.role === "assistant") return row.responseState === "complete";
      if (row.role !== "user") return true;
      if (row.operationId) return completed.has(row.operationId);
      // Legacy rows had no operation key. Require an adjacent completed reply.
      const next = messages[index + 1];
      return (
        next?.role === "assistant" &&
        !next.operationId &&
        next.responseState === "complete"
      );
    })
    .map((row) => ({
      id: row.id,
      role: row.role,
      parts: [{ type: "text", text: row.content }],
    }));
}

export async function assistantTurn(scope: {
  patientId: string;
  sessionId: string;
  actorId: string;
  actorRole: string;
  operationId: string;
  prompt: string;
}) {
  const { patientId, sessionId, actorId, actorRole, operationId, prompt } =
    scope;
  const key = await sha256Hex(
    JSON.stringify([patientId, sessionId, actorId, actorRole, operationId]),
  );
  // The existing unique message PK is the durable claim. No prompt/identity
  // data in a key, and no dependence on the current history page.
  const userMessageId = `turn:${key}:user`;
  const assistantMessageId = `turn:${key}:assistant`;
  async function recover() {
    const rows = await db.query.assistantMessages.findMany({
      where: and(
        eq(assistantMessages.patientId, patientId),
        eq(assistantMessages.sessionId, sessionId),
        inArray(assistantMessages.id, [userMessageId, assistantMessageId]),
      ),
    });
    if (!rows.length) return null;
    const user = rows.find((row) => row.id === userMessageId);
    if (
      !user ||
      user.actorId !== actorId ||
      user.actorRole !== actorRole ||
      user.role !== "user" ||
      user.content !== prompt
    ) {
      return Response.json(
        { code: "assistant_operation_conflict" },
        { status: 409 },
      );
    }
    const reply = rows.find(
      (row) => row.id === assistantMessageId && row.role === "assistant",
    );
    if (!reply) {
      if (Date.now() - user.createdAt.getTime() >= OPERATION_PENDING_MAX_AGE_MS)
        return storedTurnResponse(operationId, "", "incomplete");
      return Response.json(
        { code: "assistant_operation_pending" },
        { status: 409 },
      );
    }
    return storedTurnResponse(
      operationId,
      reply.content,
      turnMetadata(reply).responseState ?? "incomplete",
      parseMetadata(reply).safetyStatus === "escalated",
    );
  }
  return { userMessageId, assistantMessageId, recover };
}
