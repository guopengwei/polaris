import { getRuntimeEnv } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { BookOpenCheckIcon } from "lucide-react";
import type { MetaFunction } from "react-router";
import { data, href, useLoaderData } from "react-router";
import { CaregiverGuidelinesContent } from "~/components/guideline/CaregiverGuidelinesContent";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { userGuidelineSelections } from "~/lib/database/schema";
import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { resolvePatientGuidelineSelection } from "~/lib/services/guideline-selection.server";
import {
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { recordUxEvent } from "~/lib/services/ux-analytics.server";
import { parseFormString } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/guidelines";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.guidelines",
);

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

type LoaderData = {
  patient: { name: string | null };
  patientAiLanguage: LanguageCode;
  supportAiLanguage: LanguageCode;
  selectedGuidelineId: string | null;
  guidelineSelectionState:
    | "selected"
    | "pending"
    | "review_required"
    | "unavailable";
  selectedGuidelineReference: NccnGuidelineView | null;
  currentAnalysis: GuidelineAnalysisView | null;
  jobs: GuidelineJobView[];
  guidelineSummaries: NccnGuidelineSummary[];
  proxyPatientId: string;
  analysisReportV2Enabled: boolean;
};

type ActionData =
  | {
      success: true;
      intent: "get-suggestions";
      recommendations: GuidelineRecommendation[];
      jobId?: string;
      queued?: boolean;
      cached?: boolean;
    }
  | {
      success: true;
      intent: "select-guideline";
      guidelineId: string;
    }
  | {
      success: true;
      intent: "run-analysis";
      guidelineId: string;
      jobId?: string;
      queued?: boolean;
      cached?: boolean;
    }
  | {
      success: false;
      intent: "get-suggestions";
      error: "payment_required";
      creditBalance: number;
      freeTrialRemaining: number;
    }
  | {
      success: false;
      intent?: string;
      guidelineId?: string;
      error: string;
    }
  | {
      success: false;
      intent: "run-analysis";
      error: "payment_required";
      guidelineId?: string;
      creditBalance: number;
      freeTrialRemaining: number;
    };

type RouteLoaderContext = {
  cloudflare: {
    env: Env;
  };
};

export const meta: MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.guidelines?.pageTitle);

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/guidelines", {
          proxyPatientId,
        })
      : href("/dashboard/support");

    return {
      label: t("dashboard.guidelines.breadcrumb"),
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
  const caregiverLanguageResolution =
    await resolveEffectiveAiLanguageResolution({ request, user });
  const patientAiLanguage = caregiverLanguageResolution.language;
  const supportAiLanguage = caregiverLanguageResolution.language;
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const {
    getNccnGuidelineReference,
    getNccnGuidelineSummaries,
    resolveNccnGuidelineId,
  } = await import("~/lib/guidelines/nccn.server");
  const guidelineSummaries = getNccnGuidelineSummaries();

  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, proxyPatient.id))
    .limit(1);

  const storedSelectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;
  const automaticSelection = storedSelectedGuidelineId
    ? null
    : await resolvePatientGuidelineSelection(
        db,
        proxyPatient.id,
        patientAiLanguage,
      );
  const guidelineSelectionState = automaticSelection?.state ?? "selected";
  const selectedGuidelineId = storedSelectedGuidelineId
    ? (resolveNccnGuidelineId(storedSelectedGuidelineId) ??
      storedSelectedGuidelineId)
    : (automaticSelection?.guidelineId ?? null);
  const selectedGuidelineReference = selectedGuidelineId
    ? getNccnGuidelineReference(selectedGuidelineId)
    : null;

  const [allAnalyses, jobs] = await Promise.all([
    fetchGuidelineAnalyses(proxyPatient.id, {
      language: patientAiLanguage,
      audience: "all",
    }),
    fetchGuidelineJobs(proxyPatient.id, {
      language: patientAiLanguage,
      audience: "all",
    }),
  ]);

  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find(
        (a) =>
          a.guidelineId === selectedGuidelineId ||
          a.guidelineId === storedSelectedGuidelineId,
      ) ?? null)
    : null;

  return data<LoaderData>({
    patient: { name: proxyPatient.name },
    patientAiLanguage,
    supportAiLanguage,
    selectedGuidelineId,
    guidelineSelectionState,
    selectedGuidelineReference,
    currentAnalysis,
    jobs,
    guidelineSummaries,
    proxyPatientId: proxyPatient.id,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "guideline",
    ),
  });
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & { context: RouteLoaderContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    return data(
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
          "Proxy guidelines action missing env context",
          {
            hasContext: !!context,
            hasCloudflare: !!context?.cloudflare,
            method: request.method,
          },
          runtimeError,
        );
        return data<ActionData>(
          {
            success: false,
            error: uiCopy.errors.serverConfiguration,
          },
          { status: 500 },
        );
      }
    }

    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "get-suggestions") {
      try {
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user,
        });
        recordAiLanguageResolution({
          env,
          feature: "guidelines.recommendation.support",
          userRole: user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const scheduled = await scheduleGuidelineRecommendationJob(env, {
          patientId: proxyPatient.id,
          userId: billingUserId,
          userRole: user.role,
          language,
        });

        if (scheduled.cached && scheduled.result) {
          const cachedRecommendations = extractRecommendationResultsFromPayload(
            scheduled.result,
          );
          return data<ActionData>({
            success: true,
            intent,
            recommendations: cachedRecommendations,
            jobId: scheduled.jobId,
            queued: false,
            cached: true,
          });
        }

        return data<ActionData>({
          success: true,
          intent,
          recommendations: [],
          jobId: scheduled.jobId,
          queued: scheduled.queued,
          cached: scheduled.cached,
        });
      } catch (_error) {
        if (_error instanceof PaymentRequiredError) {
          return data<ActionData>(
            {
              success: false,
              intent: "get-suggestions",
              error: "payment_required",
              creditBalance: _error.creditBalance,
              freeTrialRemaining: _error.freeTrialRemaining,
            },
            { status: 402 },
          );
        }
        const message =
          _error instanceof Error ? _error.message : "unknown_error";
        const isSnapshotError =
          message.includes("snapshot_missing") ||
          message.includes("context snapshot");
        return data<ActionData>(
          {
            success: false,
            intent,
            error: isSnapshotError
              ? "snapshot_missing"
              : "ai_suggestion_failed",
          },
          { status: 500 },
        );
      }
    }

    if (intent === "select-guideline") {
      const guidelineId = parseFormString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      const { resolveNccnGuidelineId } = await import(
        "~/lib/guidelines/nccn.server"
      );
      const canonicalGuidelineId =
        resolveNccnGuidelineId(guidelineId) ?? guidelineId;

      const now = new Date();
      await db
        .insert(userGuidelineSelections)
        .values({
          patientId: proxyPatient.id,
          selectedGuidelineId: canonicalGuidelineId,
          selectedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [userGuidelineSelections.patientId],
          set: {
            selectedGuidelineId: canonicalGuidelineId,
            selectedAt: now,
            updatedAt: now,
          },
        });

      return data<ActionData>({
        success: true,
        intent,
        guidelineId: canonicalGuidelineId,
      });
    }

    if (intent === "run-analysis") {
      const guidelineId = parseFormString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      const { resolveNccnGuidelineId } = await import(
        "~/lib/guidelines/nccn.server"
      );
      const canonicalGuidelineId =
        resolveNccnGuidelineId(guidelineId) ?? guidelineId;
      try {
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user,
        });
        recordAiLanguageResolution({
          env,
          feature: "guidelines.analysis.support",
          userRole: user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const job = await scheduleGuidelineAnalysisJob(env, {
          patientId: proxyPatient.id,
          guidelineId: canonicalGuidelineId,
          audience: "caregiver",
          userId: billingUserId,
          userRole: user.role,
          force: formData.get("force") === "1",
          language,
        });
        await recordUxEvent({
          event: "guidelines_run_requested",
        });
        return data<ActionData>({
          success: true,
          intent,
          guidelineId: canonicalGuidelineId,
          jobId: job.jobId,
          queued: job.queued,
          cached: job.cached,
        });
      } catch (analysisError) {
        if (analysisError instanceof PaymentRequiredError) {
          return data<ActionData>({
            success: false,
            intent: "run-analysis",
            error: "payment_required",
            guidelineId: canonicalGuidelineId,
            creditBalance: analysisError.creditBalance,
            freeTrialRemaining: analysisError.freeTrialRemaining,
          });
        }
        const message =
          analysisError instanceof Error
            ? analysisError.message
            : "unknown_error";
        const isSnapshotError =
          message.includes("snapshot_missing") ||
          message.includes("context snapshot");
        return data<ActionData>(
          {
            success: false,
            intent,
            guidelineId: canonicalGuidelineId,
            error: isSnapshotError ? "snapshot_missing" : "analysis_failed",
          },
          { status: 500 },
        );
      }
    }

    return data<ActionData>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }

    logger.error("Proxy guidelines action error", undefined, error);
    return data<ActionData>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}

function extractRecommendationResultsFromPayload(
  payload: unknown,
): GuidelineRecommendation[] {
  if (!payload || typeof payload !== "object") return [];
  const parsed = payload as { recommendations?: GuidelineRecommendation[] };
  return parsed.recommendations ?? [];
}

export default function ProxyCaregiverGuidelinesPage() {
  const {
    patientAiLanguage,
    supportAiLanguage,
    selectedGuidelineId,
    guidelineSelectionState,
    selectedGuidelineReference,
    currentAnalysis,
    jobs,
    guidelineSummaries,
    proxyPatientId,
    analysisReportV2Enabled,
  } = useLoaderData<typeof loader>();
  const { supportWorkspace } = useTranslations();
  const t = supportWorkspace.guidelines;

  return (
    <div className="space-y-6">
      <PageHeader
        as="h2"
        size="md"
        title={
          <span className="inline-flex items-center gap-2">
            <BookOpenCheckIcon className="size-5" aria-hidden />
            {t.cardTitle}
          </span>
        }
        description={t.cardDescription}
      />

      <Card>
        <CardContent>
          <CaregiverGuidelinesContent
            patientId={proxyPatientId}
            patientAiLanguage={patientAiLanguage}
            supportAiLanguage={supportAiLanguage}
            selectedGuidelineId={selectedGuidelineId}
            guidelineSelectionState={guidelineSelectionState}
            selectedGuidelineReference={selectedGuidelineReference}
            currentAnalysis={currentAnalysis}
            jobs={jobs}
            canManage
            guidelineSummaries={guidelineSummaries}
            analysisReportV2Enabled={analysisReportV2Enabled}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
