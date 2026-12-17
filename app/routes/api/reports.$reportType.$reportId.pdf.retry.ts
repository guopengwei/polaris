import { type Env, getRuntimeEnv } from "@workers/shared/bindings";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { isCurrentPdfPresentation } from "~/lib/report-pdf/presentation";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  reportPdfFingerprint,
  reportPdfIssueId,
} from "~/lib/services/patient-report-actions-read.server";
import { retryReportPdf } from "~/lib/services/patient-report-recovery.server";
import {
  buildAnalysisReportDistributionError,
  getAnalysisReportDistributionBlock,
  parseReportPdfType,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function action({ request, params, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const reportType = parseReportPdfType(params.reportType);
  const reportId = params.reportId?.trim();

  if (!reportType || !reportId) {
    return response({ ok: false, error: "report_not_found" }, 404);
  }

  const record = await resolveReportPdfRecord({ reportType, reportId });
  if (!record) {
    return response({ ok: false, error: "report_not_found" }, 404);
  }

  await assertPatientCapability(user.id, record.patientId, "analysis.recover");

  let env = (context as { cloudflare?: { env?: Env } } | undefined)?.cloudflare
    ?.env;
  if (!env) {
    try {
      env = getRuntimeEnv();
    } catch {
      return response({ ok: false, error: "server_configuration_error" }, 500);
    }
  }

  const distributionBlock = getAnalysisReportDistributionBlock(record, env);
  if (distributionBlock) {
    return response(
      buildAnalysisReportDistributionError(record, distributionBlock),
      distributionBlock === "report_upgrade_required" ? 409 : 422,
    );
  }

  if (
    record.state === "ready" &&
    isCurrentPdfPresentation(record.pdfKey, record.reportType)
  ) {
    return response({ ok: true, status: "ready" }, 200);
  }

  try {
    const result = await retryReportPdf({
      patientId: record.patientId,
      actorId: user.id,
      issueId: reportPdfIssueId(record),
      expectedRevision: Math.floor(Date.parse(record.updatedAt ?? "") / 1000),
      sourceFingerprint: await reportPdfFingerprint(record),
      idempotencyKey:
        request.headers.get("Idempotency-Key") ??
        `pdf-recovery:${user.id}:${reportPdfIssueId(record)}:${record.updatedAt}`,
    });
    return response(
      { ok: true, status: result.state === "ready" ? "ready" : "queued" },
      202,
    );
  } catch (error) {
    if (error instanceof Response) throw error;
    return response({ ok: false, error: "pdf_retry_pending" }, 503);
  }
}

function response(body: Record<string, unknown>, status: number) {
  return data(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
