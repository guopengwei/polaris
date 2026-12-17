import { getRuntimeEnv } from "@workers/shared/bindings";
import { sql } from "drizzle-orm";
import type { ReportPdfType } from "~/lib/constants/report-pdf";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import type { PatientAction } from "~/lib/patient-actions";
import { getNextPatientRetryTime } from "./patient-recovery-lineage.server";
import {
  REPORT_FAMILIES,
  type ReportFamily,
  reportSeconds,
  reportSources,
} from "./report-index-sources.server";
import {
  getAnalysisReportDistributionBlock,
  type ReportPdfRecord,
  type ReportPdfSource,
  reportPdfRecordFromSource,
} from "./report-pdf.server";

const types = {
  guideline: "guideline",
  "trial-candidate": "trial-search",
  "second-opinion": "second-opinion",
  "deep-search": "deep-search",
  "molecular-tumor-board": "mtb",
} satisfies Record<ReportFamily, ReportPdfType>;
export function reportPdfIssueId(record: ReportPdfRecord) {
  return `pdf:${record.reportType}:${record.reportId}`;
}
export async function reportPdfFingerprint(record: ReportPdfRecord) {
  return sha256Hex(
    JSON.stringify([
      record.reportType,
      record.reportId,
      record.updatedAt,
      record.state,
    ]),
  );
}
// Rank all completed artifacts first so ready PDFs still occupy their history slots.
export async function getOutstandingPatientPdfs(
  patientIds: string[],
  now: Date,
) {
  if (!patientIds.length) return [];
  const sources = REPORT_FAMILIES.map((family) => {
    const source = reportSources[family];
    const updated =
      family === "trial-candidate"
        ? sql`coalesce(p.created_at, r.updated_at)`
        : sql`r.updated_at`;
    return sql`SELECT r.id, r.patient_id AS patientId, ${family} AS family, r.status,
      ${reportSeconds(source.generated)} AS generatedAt, ${updated} AS updatedAt,
      ${source.pdfKey} AS pdfKey, r.prompt_version AS promptVersion,
      r.schema_version AS schemaVersion, r.report_manifest AS reportManifest,
      ${family === "molecular-tumor-board" ? sql`r.metadata` : sql`NULL`} AS metadata
      FROM ${source.table} ${source.join ?? sql``} WHERE r.status = 'completed'
      AND r.patient_id IN (SELECT value FROM json_each(${JSON.stringify(patientIds)}))`;
  });
  const rows = await db.all<
    ReportPdfSource & {
      family: ReportFamily;
      updatedAt: number;
    }
  >(sql`WITH artifacts AS (${sql.join(sources, sql` UNION ALL `)}),
    ranked AS (SELECT *, row_number() OVER (PARTITION BY patientId ORDER BY generatedAt DESC, family, id) AS position FROM artifacts)
    SELECT * FROM ranked WHERE position <= 30 AND (trim(pdfKey) = 'failed' OR
       (coalesce(trim(pdfKey),'') = '' AND ${reportSeconds(sql`updatedAt`)} <= ${(now.getTime() - 300000) / 1000}))
    ORDER BY patientId, position`);
  const env = getRuntimeEnv();
  return rows
    .map((row) => reportPdfRecordFromSource(types[row.family], row))
    .filter((record) => !getAnalysisReportDistributionBlock(record, env));
}

export async function getPatientPdfActions(
  patientId: string,
  canRetry: boolean,
): Promise<PatientAction[]> {
  const issues: PatientAction[] = [];
  const now = new Date();
  for (const record of await getOutstandingPatientPdfs([patientId], now)) {
    if (!record.updatedAt) continue;
    const id = reportPdfIssueId(record);
    const next = await getNextPatientRetryTime(patientId, id, now);
    issues.push({
      id,
      kind: "failure",
      reasonCode: "report_pdf_failed",
      group: "service",
      revision: Math.floor(Date.parse(record.updatedAt) / 1000),
      fingerprint: await reportPdfFingerprint(record),
      affectedWork: [],
      sourceDocumentIds: [],
      canResolve: false,
      canRetry,
      canExclude: false,
      nextRetryAt: next > now ? next.toISOString() : null,
      cost: 0,
      taskId: null,
      itemId: null,
      refreshId: null,
    });
  }
  return issues;
}
