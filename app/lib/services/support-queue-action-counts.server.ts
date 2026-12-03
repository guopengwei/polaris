import { sql } from "drizzle-orm";
import type { ClinicalReviewKind } from "~/lib/case-refresh/types";
import { db } from "~/lib/database/db.server";
import type { DocumentStatus } from "~/lib/documents/status-machine";
import {
  classifyActionDocument,
  classifyReviewTask,
  documentReferences,
} from "./patient-action-classification";
import {
  getOutstandingPatientPdfs,
  reportPdfIssueId,
} from "./patient-report-actions-read.server";

type ReviewRow = {
  id: string;
  patientId: string;
  kind: ClinicalReviewKind;
  status: string;
  reasonCode: string | null;
  itemId: string | null;
  terminalReason: string | null;
  sourceDocumentId: string | null;
  evidenceReferences: string;
  updatedAt: number;
};
type DocumentRow = {
  id: string;
  patientId: string;
  status: DocumentStatus;
  updatedAt: number;
  insightMetadata: string | null;
  extractionMetadata: string | null;
  actionable: number;
};
type ActionRow = { patientId: string; id: string; updatedAt: number };
type OpenAction = { group: "input" | "service"; detectedAt: number };

// The caller supplies patients already authorized for clinical-report.read.
// Only counts and the timestamp of the newest outstanding issue leave this projection.
export async function getQueuePatientActionCounts(patientIds: string[]) {
  const result = new Map<
    string,
    {
      counts: { input: number; service: number; total: number };
      detectedAt: Date;
    }
  >();
  if (!patientIds.length) return result;
  const scope = sql`(SELECT value FROM json_each(${JSON.stringify(patientIds)}))`;
  const [tasks, failedItems, commands, pdfs] = await Promise.all([
    db.all<ReviewRow>(sql`WITH ranked AS (
      SELECT t.id, t.patient_id AS patientId, t.kind, t.status, t.reason_code AS reasonCode,
        t.refresh_item_id AS itemId, i.terminal_reason AS terminalReason, t.source_document_id AS sourceDocumentId,
        t.evidence_references AS evidenceReferences, t.updated_at AS updatedAt, t.created_at AS createdAt,
        t.status IN ('open','claimed') AS open,
        row_number() OVER (PARTITION BY t.patient_id, t.status IN ('open','claimed') ORDER BY t.updated_at DESC, t.id) AS position
      FROM clinical_review_tasks t LEFT JOIN case_refresh_items i ON i.id = t.refresh_item_id
      WHERE t.patient_id IN ${scope} AND t.status IN ('open','claimed','resolved','excluded'))
      SELECT * FROM ranked WHERE open OR position <= 50
      ORDER BY patientId, open DESC, CASE WHEN open THEN createdAt ELSE updatedAt END DESC, id`),
    db.all<ActionRow>(sql`WITH ranked AS (
      SELECT r.patient_id AS patientId, i.id, i.updated_at AS updatedAt, i.status,
        i.terminal_reason AS terminalReason, r.status AS refreshStatus,
        row_number() OVER (PARTITION BY r.patient_id, i.work_type
          ORDER BY r.created_at DESC, r.rowid DESC, i.sequence DESC) AS position
        FROM case_refresh_items i JOIN case_refreshes r ON r.id = i.refresh_id
        WHERE r.patient_id IN ${scope})
      SELECT patientId, id, updatedAt FROM ranked WHERE position = 1 AND status = 'failed'
      AND coalesce(terminalReason,'') <> 'prerequisite_failed' AND refreshStatus NOT IN ('excluded','canceled')`),
    db.all<ActionRow>(sql`SELECT c.patient_id AS patientId, c.issue_id AS id, c.created_at AS updatedAt
      FROM patient_resolution_commands c WHERE c.patient_id IN ${scope} AND c.command_kind IN ('resolve','retry')
      AND NOT EXISTS (SELECT 1 FROM patient_resolution_phases p WHERE p.command_id = c.id AND p.phase = 'complete')`),
    getOutstandingPatientPdfs(patientIds, new Date()),
  ]);
  const tasksWithSources = tasks.map((task) => ({
    task,
    sourceId:
      task.sourceDocumentId ?? documentReferences(task.evidenceReferences)[0],
  }));
  const sourceIds = [
    ...new Set(
      tasksWithSources.flatMap(({ sourceId }) => (sourceId ? [sourceId] : [])),
    ),
  ];
  const documents = await db.all<DocumentRow>(sql`WITH sources AS (
      SELECT d.patient_id AS patientId, d.id, d.status, max(d.updated_at,coalesce(i.updated_at,0)) AS updatedAt,
        i.insight_metadata AS insightMetadata, i.extraction_metadata AS extractionMetadata,
        (d.status IN ('manual_review','failed') OR (d.status = 'ready' AND CASE WHEN json_valid(i.insight_metadata)
            THEN json_extract(i.insight_metadata,'$.manualOverride') END = 1)) AS actionable
      FROM documents d LEFT JOIN document_insights i ON i.job_id = (
        SELECT j.job_id FROM document_insights j WHERE j.document_id = d.id ORDER BY j.updated_at DESC, j.rowid DESC LIMIT 1)
      WHERE d.patient_id IN ${scope})
      SELECT * FROM sources WHERE actionable OR id IN (SELECT value FROM json_each(${JSON.stringify(sourceIds)}))`);
  const documentsById = new Map(documents.map((doc) => [doc.id, doc]));
  const patients = new Map<string, Map<string, OpenAction>>();
  function add(
    patientId: string,
    issueId: string,
    group: OpenAction["group"],
    seconds: number,
  ) {
    let actions = patients.get(patientId);
    if (!actions) {
      actions = new Map();
      patients.set(patientId, actions);
    }
    const prior = actions.get(issueId);
    actions.set(issueId, {
      group,
      detectedAt: Math.max(prior?.detectedAt ?? 0, seconds),
    });
  }
  const representedDocuments = new Set<string>();
  const representedConditions = new Set<string>();
  const representedFailures = new Map<string, string>();
  for (const { task, sourceId } of tasksWithSources) {
    const source = sourceId ? documentsById.get(sourceId) : undefined;
    const doc = source?.patientId === task.patientId ? source : undefined;
    const { group, kind, technical, open } = classifyReviewTask(
      task,
      doc,
      task.kind === "document_review" ? doc : undefined,
      task.terminalReason,
    );
    const issueId =
      task.kind === "document_review" && doc
        ? `document:${doc.id}`
        : `review:${task.id}`;
    if (task.kind === "document_review" && doc) {
      if (
        doc.status === "failed" ||
        (technical && !open) ||
        representedDocuments.has(doc.id)
      )
        continue;
      representedDocuments.add(doc.id);
    }
    if (group === "resolved") continue;
    if (kind === "condition") {
      if (representedConditions.has(task.patientId)) continue;
      representedConditions.add(task.patientId);
    }
    if (
      kind === "failure" &&
      task.itemId &&
      !representedFailures.has(task.itemId)
    )
      representedFailures.set(task.itemId, issueId);
    add(task.patientId, issueId, group, task.updatedAt);
  }
  for (const doc of documents) {
    if (!doc.actionable || representedDocuments.has(doc.id)) continue;
    const { group } = classifyActionDocument(doc.status, doc);
    if (group !== "resolved")
      add(doc.patientId, `document:${doc.id}`, group, doc.updatedAt);
  }
  for (const item of failedItems) {
    const represented = representedFailures.get(item.id);
    if (represented) patients.get(item.patientId)?.delete(represented);
    add(item.patientId, `failure:${item.id}`, "service", item.updatedAt);
  }
  for (const pdf of pdfs) {
    if (pdf.updatedAt)
      add(
        pdf.patientId,
        reportPdfIssueId(pdf),
        "service",
        Date.parse(pdf.updatedAt) / 1000,
      );
  }
  for (const command of commands)
    add(command.patientId, command.id, "input", command.updatedAt);
  for (const [patientId, actions] of patients) {
    const counts = { input: 0, service: 0, total: actions.size };
    let timestamp = 0;
    for (const action of actions.values()) {
      counts[action.group]++;
      timestamp = Math.max(timestamp, action.detectedAt);
    }
    result.set(patientId, { counts, detectedAt: new Date(timestamp * 1000) });
  }
  return result;
}
