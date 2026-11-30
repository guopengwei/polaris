import { getRuntimeEnv } from "@workers/shared/bindings";
import { data, href } from "react-router";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import {
  DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM,
  DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE,
} from "~/lib/constants/deep-search";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { createLogger } from "~/lib/observability/logger";
import {
  type DeepSearchReportSummary,
  type DeepSearchReportView,
  DeepSearchTriggerError,
  getDeepSearchReport,
  listDeepSearchReports,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  getProxyPatientName,
  resolveProxyContext,
} from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import DeepSearchDashboardPage, { meta } from "~/routes/dashboard/deep-search";
import type { Route } from "./+types/deep-search";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.deep-search",
);

type RouteContext = {
  cloudflare: {
    env: Env;
  };
};

type LoaderData = {
  patientId: string;
  reports: DeepSearchReportSummary[];
  activeReport: DeepSearchReportView | null;
  startNewSearch: boolean;
  patientName: string | null;
  proxyPatientId: string;
  analysisReportV2Enabled: boolean;
};

type ActionResult =
  | {
      success: boolean;
      reportId?: string;
      error?: string;
    }
  | {
      success: false;
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    };

export { meta };

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/deep-search", {
          proxyPatientId,
        })
      : href("/dashboard/support");

    return {
      label: t("dashboard.deepSearch.breadcrumb"),
      to,
    };
  },
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const patientId = proxyPatient.id;
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const url = new URL(request.url);
  const startNewSearch =
    url.searchParams.get(DEEP_SEARCH_NEW_SEARCH_QUERY_PARAM) ===
    DEEP_SEARCH_NEW_SEARCH_QUERY_VALUE;
  const requestedReportId = startNewSearch
    ? null
    : url.searchParams.get("reportId");

  const reports = await listDeepSearchReports(patientId);
  const pendingReportId =
    reports.find((report) => isActiveOrPendingLlmJobStatus(report.status))
      ?.id ?? null;
  let fallbackId: string | null = null;

  if (!startNewSearch && requestedReportId) {
    if (reports.some((report) => report.id === requestedReportId)) {
      fallbackId = requestedReportId;
    }
  }

  if (!fallbackId && pendingReportId) {
    fallbackId = pendingReportId;
  }

  if (!fallbackId && !startNewSearch) {
    fallbackId = reports.at(0)?.id ?? null;
  }

  const [activeReport, patientName] = await Promise.all([
    fallbackId
      ? getDeepSearchReport(patientId, fallbackId, language)
      : Promise.resolve(null),
    getProxyPatientName(patientId),
  ]);

  return data<LoaderData>({
    patientId,
    reports,
    activeReport,
    startNewSearch,
    patientName,
    proxyPatientId,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "deep_search",
    ),
  });
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & { context: RouteContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    return data<ActionResult>(
      { success: false, error: uiCopy.common.messages.invalidRequest },
      { status: 400 },
    );
  }

  try {
    const { user } = await requireUser(request);
    if (!isCaregiverRole(user.role)) {
      throw new Response("forbidden", { status: 403 });
    }

    const { proxyPatient, billingUserId } = await resolveProxyContext(
      user.id,
      proxyPatientId,
    );

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        logger.error(
          "Proxy deep search action missing env context",
          {
            hasContext: !!context,
            hasCloudflare: !!context?.cloudflare,
            method: request.method,
          },
          runtimeError,
        );
        return data<ActionResult>(
          { success: false, error: uiCopy.errors.serverConfiguration },
          { status: 500 },
        );
      }
    }

    const formData = await request.formData();
    const intent = formData.get("intent");
    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    recordAiLanguageResolution({
      env,
      feature: "deep-search",
      userRole: user.role,
      resolution: languageResolution,
    });
    const resolvedLanguage = languageResolution.language;

    if (intent === "start-deep-search") {
      const userQuery = formData.get("userQuery");
      if (typeof userQuery !== "string" || userQuery.trim().length < 8) {
        return data<ActionResult>(
          {
            success: false,
            error: "query_too_short",
          },
          { status: 400 },
        );
      }
      const trimmedQuery = userQuery.trim();
      try {
        const { reportId } = await triggerDeepSearch(env, {
          patientId: proxyPatient.id,
          requestedBy: billingUserId,
          userRole: user.role,
          userQuery: trimmedQuery,
          language: resolvedLanguage,
        });
        return data<ActionResult>({ success: true, reportId });
      } catch (error) {
        if (error instanceof PaymentRequiredError) {
          return data<ActionResult>({
            success: false,
            error: "payment_required",
            creditBalance: error.creditBalance,
            freeTrialRemaining: error.freeTrialRemaining,
          });
        }
        if (error instanceof DeepSearchTriggerError) {
          return data<ActionResult>(
            {
              success: false,
              error: error.code,
            },
            { status: error.statusCode },
          );
        }
        logger.error("Failed to queue proxy deep search job", undefined, error);
        return data<ActionResult>(
          {
            success: false,
            error: "start_failed",
          },
          { status: 500 },
        );
      }
    }

    return data<ActionResult>(
      { success: false, error: "unknown_action" },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }

    logger.error("Proxy deep search action error", undefined, error);
    return data<ActionResult>(
      { success: false, error: uiCopy.errors.unexpected },
      { status: 500 },
    );
  }
}

export default DeepSearchDashboardPage;

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
