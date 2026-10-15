import { sql } from "drizzle-orm";

// Eligibility is evaluated in SQL before any clinical display budget. A
// historical extraction cannot crowd out a different currently accepted source.
export function acceptedSource(
  documentId: ReturnType<typeof sql>,
  jobId: ReturnType<typeof sql>,
  retainedKey?: "retainedTimelineSourceJobIds" | "retainedLabSourceJobIds",
) {
  const latest = sql`(SELECT j.id FROM document_processing_jobs j WHERE j.document_id = d.id
    ORDER BY j.queued_at DESC, j.rowid DESC LIMIT 1)`;
  const retained = retainedKey
    ? sql`OR EXISTS (
    SELECT 1 FROM document_insights i, json_each(CASE WHEN json_valid(i.insight_metadata) THEN i.insight_metadata ELSE '{}' END, ${`$.${retainedKey}`}) r
    WHERE i.job_id = ${latest} AND r.value = ${jobId})`
    : sql``;
  return sql`EXISTS (SELECT 1 FROM documents d WHERE d.id = ${documentId}
    AND d.status = 'ready' AND (${jobId} = ${latest} ${retained}))`;
}
