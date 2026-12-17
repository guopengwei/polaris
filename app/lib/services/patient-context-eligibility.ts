import { and, isNull, or, sql } from "drizzle-orm";

import { biomarkerResults, timelineEvents } from "~/lib/database/schema";

// Eligibility is evaluated in SQL before any clinical display budget. A
// historical extraction cannot crowd out a different currently accepted source.
export function acceptedSource(
  documentId: ReturnType<typeof sql>,
  jobId: ReturnType<typeof sql>,
  retainedKey?: "retainedTimelineSourceJobIds" | "retainedLabSourceJobIds",
  patientId?: string,
) {
  const latest = sql`(SELECT j.id FROM document_processing_jobs j WHERE j.document_id = d.id
    ORDER BY j.queued_at DESC, j.rowid DESC LIMIT 1)`;
  const retained = retainedKey
    ? sql`OR EXISTS (
    SELECT 1 FROM document_insights i, json_each(CASE WHEN json_valid(i.insight_metadata) THEN i.insight_metadata ELSE '{}' END, ${`$.${retainedKey}`}) r
    WHERE i.job_id = ${latest} AND r.value = ${jobId})`
    : sql``;
  return sql`EXISTS (SELECT 1 FROM documents d WHERE d.id = ${documentId}
    AND d.status = 'ready'
    AND NOT EXISTS (SELECT 1 FROM document_insights pending WHERE pending.job_id = ${latest}
      AND CASE WHEN json_valid(pending.insight_metadata) THEN json_extract(pending.insight_metadata, '$.pendingResolutionCommandId') END IS NOT NULL) ${patientId === undefined ? sql`` : sql`AND d.patient_id = ${patientId}`} AND (${jobId} = ${latest} ${retained}))`;
}

export function acceptedLabSource(patientId: string) {
  return or(
    and(
      isNull(biomarkerResults.documentId),
      isNull(biomarkerResults.sourceJobId),
    ),
    acceptedSource(
      sql`${biomarkerResults.documentId}`,
      sql`${biomarkerResults.sourceJobId}`,
      "retainedLabSourceJobIds",
      patientId,
    ),
  );
}

export function acceptedTimelineSource(patientId: string) {
  return or(
    and(isNull(timelineEvents.documentId), isNull(timelineEvents.sourceJobId)),
    acceptedSource(
      sql`${timelineEvents.documentId}`,
      sql`${timelineEvents.sourceJobId}`,
      "retainedTimelineSourceJobIds",
      patientId,
    ),
  );
}
