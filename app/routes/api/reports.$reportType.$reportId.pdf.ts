import type { Env } from "@workers/shared/bindings";
import { getR2Binding } from "@workers/shared/bindings";
import type { LoaderFunctionArgs } from "react-router";
import { sha256Hex } from "~/lib/crypto/hash";
import { currentEducationPdf } from "~/lib/pro-reports/artifacts";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  buildAnalysisReportDistributionError,
  getAnalysisReportDistributionBlock,
  parseReportPdfType,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";

function createJsonErrorResponse(
  errorCode: string,
  status: number,
  details?: Record<string, unknown>,
) {
  return new Response(
    JSON.stringify(details ?? { error: errorCode, errorCode }),
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/json; charset=utf-8",
      },
    },
  );
}

export async function loader({ request, params, context }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const reportType = parseReportPdfType(params.reportType);
  const reportId = params.reportId?.trim();

  if (!reportType || !reportId) {
    return createJsonErrorResponse("report_not_found", 404);
  }

  const record = await resolveReportPdfRecord({
    reportType,
    reportId,
  });

  if (!record) {
    return createJsonErrorResponse("report_not_found", 404);
  }

  await assertPatientCapability(
    user.id,
    record.patientId,
    "clinical-report.read",
  );

  const runtimeEnv = (context as { cloudflare?: { env?: Env } } | undefined)
    ?.cloudflare?.env;
  const distributionBlock = getAnalysisReportDistributionBlock(
    record,
    runtimeEnv ?? {},
  );
  if (distributionBlock) {
    return createJsonErrorResponse(
      distributionBlock,
      distributionBlock === "report_upgrade_required" ? 409 : 422,
      buildAnalysisReportDistributionError(record, distributionBlock),
    );
  }

  if (record.state === "generating") {
    return createJsonErrorResponse("pdf_generating", 409);
  }

  if (record.state === "failed") {
    return createJsonErrorResponse("pdf_unavailable", 410);
  }

  if (!record.pdfKey) {
    return createJsonErrorResponse("pdf_generating", 409);
  }

  const requestedRevision = new URL(request.url).searchParams.get("revision");
  if (
    reportType === "patient-education" &&
    requestedRevision !== null &&
    (!record.educationSourceRef ||
      requestedRevision !== (await sha256Hex(record.educationSourceRef)))
  ) {
    return createJsonErrorResponse("report_revision_changed", 409);
  }

  const r2 = getR2Binding(runtimeEnv);
  const object = await r2.get(record.pdfKey);

  if (
    reportType === "patient-education" &&
    object &&
    !currentEducationPdf(
      object.customMetadata,
      record.educationSourceRef ?? null,
    )
  ) {
    return createJsonErrorResponse("report_revision_changed", 409);
  }

  if (!object) {
    return createJsonErrorResponse("pdf_unavailable", 404);
  }

  const contentDispositionFileName = record.fileName.replace(/"/g, "'");

  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="${contentDispositionFileName}"`,
    "Cache-Control": "private, no-store",
  });

  if (typeof object.size === "number" && Number.isFinite(object.size)) {
    headers.set("Content-Length", String(object.size));
  }

  return new Response(object.body, {
    status: 200,
    headers,
  });
}
