import { and, count, eq, gt, isNull, max, sql, sum } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  documents,
  messageThreads,
  patientAttentionEvents,
  patientCaregivers,
  todo,
} from "~/lib/database/schema";
import { pendingTask } from "~/lib/task-state.server";
import {
  REPORT_FAMILIES,
  reportSeconds,
  reportSources,
} from "./report-index-sources.server";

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
    isNull(patientCaregivers.revokedAt),
    isNull(patientCaregivers.deletedAt),
  );
  const [
    relationships,
    attentionEvents,
    unreadThreads,
    openTodos,
    actionableDocuments,
    actionRevision,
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
      .where(and(relationshipScope, pendingTask)),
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
    readActionRevision(caregiverId),
  ]);

  const snapshot = JSON.stringify({
    relationships: relationships[0] ?? null,
    attentionEvents: attentionEvents[0] ?? null,
    unreadThreads: unreadThreads[0] ?? null,
    openTodos: openTodos[0] ?? null,
    actionableDocuments: actionableDocuments[0] ?? null,
    actionRevision,
  });

  return {
    caregiverId,
    cursor: await hashCursor(snapshot),
  };
}

async function readActionRevision(caregiverId: string) {
  const cutoff = Math.floor((Date.now() - 300_000) / 1000);
  const reports = REPORT_FAMILIES.map((family) => {
    const source = reportSources[family];
    const updated = reportSeconds(
      family === "trial-candidate"
        ? sql`coalesce(p.created_at,r.updated_at)`
        : sql`r.updated_at`,
    );
    return sql`SELECT r.patient_id, ${family} AS kind,
      CASE WHEN trim(${source.pdfKey}) = 'failed' THEN 'failed'
        WHEN coalesce(trim(${source.pdfKey}), '') <> '' THEN 'ready'
        WHEN ${updated} <= ${cutoff} THEN 'stalled' ELSE 'generating' END AS state,
      ${updated} AS revision FROM ${source.table} ${source.join ?? sql``}
      WHERE r.patient_id IN scope AND r.status = 'completed'`;
  });
  // Only aggregate metadata enters the cursor. Count separate states per patient
  // so a resolution for one patient cannot cancel a new issue for another.
  return db.all<{
    patient: string;
    kind: string;
    state: string;
    total: number;
    revision: number;
  }>(sql`
    WITH scope AS (SELECT pc.patient_id FROM patient_caregivers pc JOIN user u ON u.id = pc.patient_id
      WHERE pc.caregiver_id = ${caregiverId} AND pc.status = 'accepted' AND pc.deleted_at IS NULL AND pc.revoked_at IS NULL AND coalesce(u.banned,0) = 0),
    records(patient,kind,state,revision) AS (
      SELECT patient_id, 'review', status, revision FROM clinical_review_tasks WHERE patient_id IN scope
      UNION ALL SELECT patient_id, 'document', status, status_version FROM documents WHERE patient_id IN scope
      UNION ALL SELECT d.patient_id, 'insight', coalesce(i.reviewed_at,0), i.updated_at FROM document_insights i JOIN documents d ON d.id = i.document_id WHERE d.patient_id IN scope
    ),
    work(patient,kind,state,revision) AS (
      SELECT patient_id, 'refresh', status, updated_at FROM case_refreshes WHERE patient_id IN scope
      UNION ALL SELECT r.patient_id, 'item', i.status, i.revision FROM case_refresh_items i JOIN case_refreshes r ON r.id = i.refresh_id WHERE r.patient_id IN scope
      UNION ALL SELECT c.patient_id, 'command', c.command_kind, c.created_at FROM patient_resolution_commands c
        WHERE c.patient_id IN scope AND c.command_kind IN ('retry','resolve')
        AND NOT EXISTS (SELECT 1 FROM patient_resolution_phases p WHERE p.command_id = c.id AND p.phase = 'complete')
    ),
    publications(patient,kind,state,revision) AS (
      ${sql.join(reports, sql` UNION ALL `)}
    ),
    sources AS (
      SELECT * FROM records UNION ALL SELECT * FROM work UNION ALL SELECT * FROM publications
    )
    SELECT patient, kind, state, count(*) AS total, sum(revision) AS revision FROM sources
    GROUP BY patient, kind, state ORDER BY patient, kind, state`);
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
