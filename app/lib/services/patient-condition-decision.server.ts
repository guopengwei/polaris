import { and, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { sha256Hex } from "~/lib/crypto/hash";
import type * as schema from "~/lib/database/schema";
import {
  documentInsights,
  documentProcessingJobs,
  documents,
  patientConditionDecisions,
} from "~/lib/database/schema";
import type { PatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
export async function getPatientConditionDecision(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
  includeExcluded = false,
) {
  const [decision] = await db
    .select()
    .from(patientConditionDecisions)
    .where(eq(patientConditionDecisions.patientId, patientId))
    .orderBy(sql`${patientConditionDecisions}.rowid DESC`)
    .limit(1);
  if (!includeExcluded && decision?.provenance === "record") {
    if (!decision.sourceDocumentId || !decision.sourceJobId) return undefined;
    const document = await db.query.documents.findFirst({
      where: and(
        eq(documents.id, decision.sourceDocumentId),
        eq(documents.patientId, patientId),
      ),
      columns: { status: true },
    });
    if (!document || document.status !== "ready") return undefined;
    const latestJob = await db.query.documentProcessingJobs.findFirst({
      where: eq(documentProcessingJobs.documentId, decision.sourceDocumentId),
      orderBy: (job, { desc }) => [desc(job.queuedAt), sql`rowid DESC`],
      columns: { id: true },
    });
    if (latestJob?.id !== decision.sourceJobId) return undefined;
    const source = await db.query.documentInsights.findFirst({
      where: and(
        eq(documentInsights.jobId, decision.sourceJobId),
        eq(documentInsights.documentId, decision.sourceDocumentId),
      ),
      columns: { jobId: true },
    });
    if (!source) return undefined;
  }
  return decision;
}
export async function snapshotConditionFromDecision(
  explicitDecision: typeof patientConditionDecisions.$inferSelect,
): Promise<NonNullable<PatientSnapshotMetadata["condition"]>> {
  return {
    label: explicitDecision.label,
    source:
      explicitDecision.provenance === "record" ? "diagnosis_entity" : "profile",
    evidenceSource: "user_confirmation",
    selectionRule: "user_selected_diagnosis_v1",
    selectedByUserId: explicitDecision.actorId,
    selectedAt: explicitDecision.createdAt.toISOString(),
    reviewerAuthority: explicitDecision.reviewerAuthority,
    provenance: explicitDecision.provenance,
    decisionId: explicitDecision.id,
    resolverVersion: 3,
    conditionFingerprint: await sha256Hex(JSON.stringify(explicitDecision)),
    sourceDocumentIds: explicitDecision.sourceDocumentId
      ? [explicitDecision.sourceDocumentId]
      : [],
    sourceJobIds: explicitDecision.sourceJobId
      ? [explicitDecision.sourceJobId]
      : [],
    ...(explicitDecision.sourceDocumentId
      ? { sourceDocumentId: explicitDecision.sourceDocumentId }
      : {}),
    ...(explicitDecision.sourceJobId
      ? { sourceJobId: explicitDecision.sourceJobId }
      : {}),
  };
}

export async function hasArchivedPatientRecords(
  db: DrizzleD1Database<typeof schema>,
  patientId: string,
) {
  const [record] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(
      and(eq(documents.patientId, patientId), eq(documents.status, "archived")),
    )
    .limit(1);
  return Boolean(record);
}

export function sameConditionDecision(
  previous: typeof patientConditionDecisions.$inferSelect | undefined,
  decision: {
    label: string;
    provenance: string;
    sourceDocumentId?: string;
    sourceJobId?: string;
  },
  actorId: string,
  authority: string,
) {
  return Boolean(
    previous &&
      previous.label === decision.label &&
      previous.provenance === decision.provenance &&
      previous.actorId === actorId &&
      previous.reviewerAuthority === authority &&
      (previous.sourceDocumentId ?? null) ===
        (decision.sourceDocumentId ?? null) &&
      (previous.sourceJobId ?? null) === (decision.sourceJobId ?? null),
  );
}
