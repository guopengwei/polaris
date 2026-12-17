import { type Env, getRuntimeEnv } from "@workers/shared/bindings";
import type { LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import {
  buildReportUpgradeRequiredPayload,
  normalizeAnalysisReportForViewer,
} from "~/lib/analysis-report/viewer-compatibility";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  getDeepSearchReport,
  listDeepSearchReports,
} from "~/lib/services/deep-search-worker.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";

export async function loader({ request, params, context }: LoaderFunctionArgs) {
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

  const headers = { "Cache-Control": "private, no-store" };
  if (url.searchParams.get("view") === "summary") {
    // Observe a single authorized history row, including reports outside
    // the recent-results window. Never return rounds or full text for polls.
    const [summary] = await listDeepSearchReports(patientId, {
      reportId,
      limit: 1,
    });
    if (!summary)
      throw new Response(errorsT.reportNotFound, { status: 404, headers });
    return data({ patientId, report: summary }, { headers });
  }

  const report = await getDeepSearchReport(patientId, reportId, language);
  if (!report) {
    throw new Response(errorsT.reportNotFound, { status: 404 });
  }

  let env = (context as { cloudflare?: { env?: Env } } | undefined)?.cloudflare
    ?.env;
  if (!env) {
    try {
      env = getRuntimeEnv();
    } catch {
      env = undefined;
    }
  }
  const state = normalizeAnalysisReportForViewer({
    artifactId: report.report.id,
    engine: "deep_search",
    promptVersion: report.report.promptVersion,
    schemaVersion: report.report.schemaVersion,
    manifest: report.report.reportManifest,
    detail: report,
    v2Enabled: isAnalysisReportV2Enabled(env ?? {}, "deep_search"),
  });
  if (state.compatibility === "legacy" && state.upgradeEligible) {
    return data(buildReportUpgradeRequiredPayload(state), {
      status: 409,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  if (state.compatibility === "unsupported") {
    return data(
      {
        ok: false,
        error: "unsupported_report_version",
        code: "unsupported_report_version",
        artifactId: state.artifactId,
        engine: state.engine,
        promptVersion: state.promptVersion,
        schemaVersion: state.schemaVersion,
        targetPromptVersion: state.targetPromptVersion,
        targetSchemaVersion: state.targetSchemaVersion,
        upgradeEligible: false,
      },
      { status: 422, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  return data({ ...report, patientId }, { headers });
}
