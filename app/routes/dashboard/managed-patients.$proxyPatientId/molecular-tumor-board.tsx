import { getRuntimeEnv } from "@workers/shared/bindings";
import { data, href } from "react-router";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { managedPatientRoutes } from "~/lib/routes";
import {
  getTumorBoardSources,
  listMolecularTumorBoardTasks,
  refreshMolecularTumorBoardTask,
  startMolecularTumorBoardTask,
} from "~/lib/services/molecular-tumor-board.server";
import { resolveTumorBoardStartSources } from "~/lib/services/molecular-tumor-board-source-resolution.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  getProxyPatientName,
  resolveProxyContext,
} from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import MolecularTumorBoardRoute, {
  meta,
} from "~/routes/dashboard/molecular-tumor-board";
import type { Route } from "./+types/molecular-tumor-board";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.molecular-tumor-board",
);

type RouteContext = {
  cloudflare: { env: Env };
};

type LoaderData = {
  sources: Awaited<ReturnType<typeof getTumorBoardSources>>;
  tasks: Awaited<ReturnType<typeof listMolecularTumorBoardTasks>>;
  patientName: string | null;
  viewerV2Enabled: boolean;
  structuredViewerEnabled: boolean;
  trialMatchingHref: string;
  analysisReportV2Enabled: boolean;
  proxyPatientId: string;
};

type ActionResult =
  | {
      success: true;
      taskId: string;
      status: LoaderData["tasks"][number]["status"];
      cached?: boolean;
    }
  | {
      success: true;
      refreshed: true;
      taskId: string;
      status: LoaderData["tasks"][number]["status"];
      reportMarkdown?: string | null;
      lastError?: string | null;
    }
  | {
      success: false;
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    }
  | { success: false; error: string };

function isFeatureFlagEnabled(value: string | undefined, defaultValue = true) {
  if (!value) return defaultValue;

  const normalized = value.trim().toLowerCase();
  if (["0", "false", "off", "no", "disabled"].includes(normalized)) {
    return false;
  }
  if (["1", "true", "on", "yes", "enabled"].includes(normalized)) {
    return true;
  }

  return defaultValue;
}

function readFeatureFlag(
  env: Env | undefined,
  flagName: string,
): string | undefined {
  if (!env) return undefined;

  const value = (env as unknown as Record<string, unknown>)[flagName];
  return typeof value === "string" ? value : undefined;
}

export { meta };

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href(
          "/dashboard/managed-patients/:proxyPatientId/molecular-tumor-board",
          {
            proxyPatientId,
          },
        )
      : href("/dashboard/support");

    return {
      label: t("dashboard.molecularTumorBoard.breadcrumb"),
      to,
    };
  },
};

export async function loader({
  request,
  params,
  context,
}: Route.LoaderArgs & { context: RouteContext }) {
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

  let env = context.cloudflare?.env as Env | undefined;
  if (!env) {
    try {
      env = getRuntimeEnv();
    } catch {
      env = undefined;
    }
  }

  const viewerV2Enabled = isFeatureFlagEnabled(
    readFeatureFlag(env, "MTB_VIEWER_V2"),
    true,
  );

  const [sources, tasks, patientName] = await Promise.all([
    getTumorBoardSources(patientId),
    listMolecularTumorBoardTasks(patientId),
    getProxyPatientName(patientId),
  ]);

  return data<LoaderData>({
    sources,
    tasks,
    patientName,
    viewerV2Enabled,
    structuredViewerEnabled:
      readFeatureFlag(env, "MTB_STRUCTURED_VIEWER_V1") === "true",
    trialMatchingHref: managedPatientRoutes.trials(proxyPatientId),
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      env ?? {},
      "molecular_tumor_board",
    ),
    proxyPatientId,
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
      {
        success: false,
        error: uiCopy.common.messages.invalidRequest,
      },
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
          "Proxy molecular tumor board action missing env context",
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
      feature: "molecular-tumor-board",
      userRole: user.role,
      resolution: languageResolution,
    });

    if (intent === "start") {
      const sources = await resolveTumorBoardStartSources(
        proxyPatient.id,
        formData,
      );
      if (!sources.pathologyReport || !sources.genomicsReport) {
        return data<ActionResult>(
          { success: false, error: "missing_sources" },
          { status: 400 },
        );
      }
      try {
        const result = await startMolecularTumorBoardTask(env, {
          patientId: proxyPatient.id,
          billingUserId,
          userRole: user.role,
          sources,
          language: languageResolution.language,
        });
        return data<ActionResult>({
          success: true,
          taskId: result.taskId,
          status: result.status,
          cached: result.cached ?? false,
        });
      } catch (error) {
        if (error instanceof PaymentRequiredError) {
          return data<ActionResult>(
            {
              success: false,
              error: "payment_required",
              creditBalance: error.creditBalance,
              freeTrialRemaining: error.freeTrialRemaining,
            },
            { status: 402 },
          );
        }
        throw error;
      }
    }

    if (intent === "refresh") {
      const taskId = formData.get("taskId");
      if (typeof taskId !== "string" || taskId.trim().length === 0) {
        return data<ActionResult>(
          { success: false, error: "task_id_required" },
          { status: 400 },
        );
      }
      const refreshResult = await refreshMolecularTumorBoardTask(env, {
        patientId: proxyPatient.id,
        taskId: taskId.trim(),
      });
      return data<ActionResult>({
        success: true,
        refreshed: true,
        taskId: taskId.trim(),
        status: refreshResult.status,
        reportMarkdown: refreshResult.reportMarkdown,
        lastError: refreshResult.lastError,
      });
    }

    return data<ActionResult>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    logger.error("Proxy molecular tumor board action error", undefined, error);
    return data<ActionResult>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}

export default MolecularTumorBoardRoute;
