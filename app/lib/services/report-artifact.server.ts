import { loadReportData } from "@workers/pdf/data-loaders";
import { getRuntimeEnv } from "@workers/shared/bindings";
import { createReportPdfQueueMessage } from "@workers/shared/queues";
import { requirePatientWorkspaceCapability } from "./patient-workspace-access-request.server";
import {
  getAnalysisReportDistributionBlock,
  parseReportPdfType,
  resolveReportPdfRecord,
} from "./report-pdf.server";

/** An artifact destination cannot silently substitute a newer report. */
export async function loadReportArtifact(input: {
  request: Request;
  patientId: string;
  reportType: string | undefined;
  reportId: string | undefined;
}) {
  await requirePatientWorkspaceCapability(
    input.request,
    input.patientId,
    "clinical-report.read",
  );
  const reportType = parseReportPdfType(input.reportType);
  const reportId = input.reportId?.trim();
  if (!reportType || !reportId || reportType === "patient-education")
    throw new Response(null, { status: 404 });
  const record = await resolveReportPdfRecord({ reportType, reportId });
  if (!record || record.patientId !== input.patientId)
    throw new Response(null, { status: 404 });
  const env = getRuntimeEnv();
  const blocked = getAnalysisReportDistributionBlock(record, env);
  const report = blocked
    ? null
    : await loadReportData(
        env,
        createReportPdfQueueMessage({
          reportType,
          reportId,
          patientId: input.patientId,
        }),
      );
  return { record, report, blocked };
}
