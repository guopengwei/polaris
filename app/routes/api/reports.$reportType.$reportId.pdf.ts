import type { Env } from "@workers/shared/bindings";
import { getR2Binding } from "@workers/shared/bindings";
import type { LoaderFunctionArgs } from "react-router";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
import {
  parseReportPdfType,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function loader({ request, params, context }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const reportType = parseReportPdfType(params.reportType);
  const reportId = params.reportId?.trim();

  if (!reportType || !reportId) {
    return new Response("Report not found", { status: 404 });
  }

  const record = await resolveReportPdfRecord({
    reportType,
    reportId,
  });

  if (!record) {
    return new Response("Report not found", { status: 404 });
  }

  await assertPatientAccess(user.id, user.role, record.patientId);

  if (record.state === "generating") {
    return new Response("PDF is still generating", { status: 409 });
  }

  if (record.state === "failed") {
    return new Response("PDF generation failed", { status: 410 });
  }

  if (!record.pdfKey) {
    return new Response("PDF is still generating", { status: 409 });
  }

  const runtimeEnv = (context as { cloudflare?: { env?: Env } } | undefined)
    ?.cloudflare?.env;
  const r2 = getR2Binding(runtimeEnv);
  const object = await r2.get(record.pdfKey);

  if (!object) {
    return new Response("PDF file not found", { status: 404 });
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
