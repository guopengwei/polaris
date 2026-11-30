import { getRuntimeEnv } from "@workers/shared/bindings";
import type { ReportPdfType } from "~/lib/constants/report-pdf";
import { sha256Hex } from "~/lib/crypto/hash";
import type { PatientAction } from "~/lib/patient-actions";
import { getNextPatientRetryTime } from "./patient-recovery-lineage.server";
import { getReportIndex, type ReportFamily } from "./report-index.server";
import {
  getAnalysisReportDistributionBlock,
  type ReportPdfRecord,
  resolveReportPdfRecord,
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
export async function getPatientPdfActions(
  patientId: string,
  canRetry: boolean,
): Promise<PatientAction[]> {
  const index = await getReportIndex({
    patientIds: [patientId],
    scope: "patient",
    pageSize: 30,
  });
  const issues: PatientAction[] = [];
  const now = new Date();
  for (const artifact of index.artifacts) {
    if (artifact.pdfAvailable) continue;
    const record = await resolveReportPdfRecord({
      reportType: types[artifact.family],
      reportId: artifact.artifactId,
    });
    if (
      !record ||
      record.state === "ready" ||
      record.state === "not_requested" ||
      !record.updatedAt ||
      getAnalysisReportDistributionBlock(record, getRuntimeEnv())
    )
      continue;
    // Normal PDF preparation is not an error. Surface a durable failure, or
    // preparation with no progress for at least five minutes.
    if (
      record.state !== "failed" &&
      now.getTime() - Date.parse(record.updatedAt) < 300_000
    )
      continue;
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
