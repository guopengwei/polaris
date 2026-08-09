import { and, eq, gte } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { patientAttentionEvents } from "~/lib/database/schema";

const ACUTE_RISK_DEDUPE_WINDOW_MS = 6 * 60 * 60 * 1_000;

type RecordAcuteRiskAttentionInput = {
  patientId: string;
  caregiverId?: string | null;
  category: string;
  ruleId: string;
  source: "assistant_chat" | "self_report";
  sourceRecordId?: string | null;
};

function parseMetadata(value: string | null) {
  if (!value) return null;
  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Opens a critical care-team attention event without claiming that a monitored
 * emergency service exists. Immediate deterministic emergency guidance remains
 * the primary response; this event is an operational follow-up signal only.
 */
export async function recordAcuteRiskAttentionEvent(
  input: RecordAcuteRiskAttentionInput,
): Promise<{ id: string; created: boolean }> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - ACUTE_RISK_DEDUPE_WINDOW_MS);
  const recent = await db.query.patientAttentionEvents.findMany({
    where: and(
      eq(patientAttentionEvents.patientId, input.patientId),
      eq(patientAttentionEvents.reason, "manual_review"),
      eq(patientAttentionEvents.status, "open"),
      gte(patientAttentionEvents.detectedAt, cutoff),
    ),
    orderBy: (event, { desc }) => [desc(event.detectedAt)],
    limit: 25,
  });

  const duplicate = recent.find((event) => {
    const metadata = parseMetadata(event.metadata);
    return (
      metadata?.kind === "acute_risk" &&
      metadata.category === input.category &&
      metadata.source === input.source
    );
  });
  if (duplicate) {
    return { id: duplicate.id, created: false };
  }

  const id = crypto.randomUUID();
  await db.insert(patientAttentionEvents).values({
    id,
    patientId: input.patientId,
    caregiverId: input.caregiverId ?? null,
    reason: "manual_review",
    severity: "critical",
    status: "open",
    metadata: JSON.stringify({
      kind: "acute_risk",
      category: input.category,
      ruleId: input.ruleId,
      source: input.source,
      sourceRecordId: input.sourceRecordId ?? null,
      monitoringAssurance: "none",
      schemaVersion: 1,
    }),
    detectedAt: now,
    clearedAt: null,
    expiresAt: null,
    createdAt: now,
    updatedAt: now,
  });

  return { id, created: true };
}
