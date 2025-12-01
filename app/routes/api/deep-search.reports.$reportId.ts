import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { getDeepSearchReport } from "~/lib/services/deep-search-worker.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const reportId = params.reportId;
  if (!reportId) {
    throw new Response("Report ID is required", { status: 400 });
  }

  const url = new URL(request.url);
  const patientId = url.searchParams.get("patientId");
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  await ensureFeatureAccess({
    request,
    patientId,
    feature: "deep-search",
    requireManage: false,
  });

  const report = await getDeepSearchReport(patientId, reportId);
  if (!report) {
    throw new Response("Report not found", { status: 404 });
  }

  return data(report);
}
