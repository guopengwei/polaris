import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  buildReportPdfPollSignature,
  parseReportPdfType,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const url = new URL(request.url);
  const reportType = parseReportPdfType(url.searchParams.get("reportType"));
  const reportId = url.searchParams.get("reportId")?.trim();

  if (!reportType || !reportId) {
    return data(
      {
        error: "report_type_and_id_required",
      },
      { status: 400 },
    );
  }

  const record = await resolveReportPdfRecord({
    reportType,
    reportId,
  });

  if (!record) {
    return data({
      signature: buildReportPdfPollSignature(null),
      state: "missing" as const,
      updatedAt: null,
    });
  }

  await assertPatientCapability(
    user.id,
    record.patientId,
    "clinical-report.read",
  );

  return data({
    signature: buildReportPdfPollSignature(record),
    state: record.state,
    updatedAt: record.updatedAt,
  });
}
