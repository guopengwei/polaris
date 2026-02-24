import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { getDeepSearchReport } from "~/lib/services/deep-search-worker.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorsT = uiCopy.dashboard.deepSearch.apiErrors;
  const reportId = params.reportId;
  if (!reportId) {
    throw new Response(errorsT.reportIdRequired, { status: 400 });
  }

  const url = new URL(request.url);
  const patientId = url.searchParams.get("patientId");
  if (!patientId) {
    throw new Response(errorsT.patientIdRequired, { status: 400 });
  }

  await ensureFeatureAccess({
    request,
    patientId,
    feature: "deep-search",
    requireManage: false,
  });

  const report = await getDeepSearchReport(patientId, reportId, language);
  if (!report) {
    throw new Response(errorsT.reportNotFound, { status: 404 });
  }

  return data(report);
}
