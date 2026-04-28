import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq, ne, sql } from "drizzle-orm";
import { data, href } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  patientContextSnapshots,
  userGuidelineSelections,
} from "~/lib/database/schema";
import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import {
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import {
  ensureLatestSnapshot,
  getSnapshotDataHash,
} from "~/lib/services/patient-context.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  getProxyPatientName,
  resolveProxyContext,
} from "~/lib/services/proxy-patient.server";
import { recordUxEvent } from "~/lib/services/ux-analytics.server";
import { parseFormString } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";
import GuidelinesPage, { meta } from "~/routes/dashboard/guidelines";
import type { Route } from "./+types/guidelines";

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

type LoaderData = {
  patient: { name: string | null };
  hasLanguageMismatchData: boolean;
  snapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  latestSnapshotDocumentCount: number | null;
  analysisSnapshotDocumentCount: number | null;
  analysisSnapshotDataHash: string | null;
  selectedGuidelineId: string | null;
  selectedGuidelineReference: NccnGuidelineView | null;
  currentAnalysis: GuidelineAnalysisView | null;
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  guidelineSummaries: NccnGuidelineSummary[];
  proxyPatientId: string;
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

export { meta };

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/proxy/:proxyPatientId/guidelines", { proxyPatientId })
      : href("/dashboard/caregiver/overview");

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

  // Ownership already validated by the parent layout loader via resolveProxyContext.
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;

  const { getNccnGuidelineReference, getNccnGuidelineSummaries } = await import(
    "~/lib/guidelines/nccn.server"
  );
  const guidelineSummaries = getNccnGuidelineSummaries();

  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, proxyPatientId))
    .limit(1);

  const selectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;
  const selectedGuidelineReference = selectedGuidelineId
    ? getNccnGuidelineReference(selectedGuidelineId)
    : null;

  const [allAnalyses, jobs, snapshot, hasMismatchRuns, hasMismatchJobs] =
    await Promise.all([
      fetchGuidelineAnalyses(proxyPatientId, { language: aiLanguage }),
      fetchGuidelineJobs(proxyPatientId, { language: aiLanguage }),
      ensureLatestSnapshot(db, proxyPatientId, { language: aiLanguage }),
      db
        .select({ one: sql<number>`1` })
        .from(guidelineAnalysisRuns)
        .where(
          and(
            eq(guidelineAnalysisRuns.patientId, proxyPatientId),
            eq(guidelineAnalysisRuns.audience, "patient"),
            ne(
              sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
              aiLanguage,
            ),
          ),
        )
        .limit(1)
        .then((rows) => rows.length > 0),
      db
        .select({ one: sql<number>`1` })
        .from(guidelineJobs)
        .where(
          and(
            eq(guidelineJobs.patientId, proxyPatientId),
            eq(guidelineJobs.audience, "patient"),
            ne(
              sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
              aiLanguage,
            ),
          ),
        )
        .limit(1)
        .then((rows) => rows.length > 0),
    ]);
  const hasLanguageMismatchData = hasMismatchRuns || hasMismatchJobs;
  const snapshotHash = snapshot?.inputHash ?? null;
  const latestSnapshotDataHash = getSnapshotDataHash(
    snapshot?.metadata ?? null,
  );
  const latestSnapshotDocumentCount = snapshot?.documentCount ?? null;

  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find((a) => a.guidelineId === selectedGuidelineId) ?? null)
    : null;

  let analysisSnapshotDocumentCount: number | null = null;
  let analysisSnapshotDataHash: string | null = null;
  if (currentAnalysis?.contextHash) {
    if (snapshot && snapshot.inputHash === currentAnalysis.contextHash) {
      analysisSnapshotDocumentCount = snapshot.documentCount;
      analysisSnapshotDataHash = latestSnapshotDataHash;
    } else {
      const analysisSnapshot = await db.query.patientContextSnapshots.findFirst(
        {
          where: and(
            eq(patientContextSnapshots.patientId, proxyPatientId),
            eq(patientContextSnapshots.inputHash, currentAnalysis.contextHash),
          ),
        },
      );
      analysisSnapshotDocumentCount = analysisSnapshot?.documentCount ?? null;
      analysisSnapshotDataHash = getSnapshotDataHash(
        analysisSnapshot?.metadata ?? null,
      );
    }
  }

  const proxyPatientName = await getProxyPatientName(proxyPatientId);

  return data<LoaderData>({
    patient: { name: proxyPatientName },
    hasLanguageMismatchData,
    snapshotHash,
    latestSnapshotDataHash,
    latestSnapshotDocumentCount,
    analysisSnapshotDocumentCount,
    analysisSnapshotDataHash,
    selectedGuidelineId,
    selectedGuidelineReference,
    currentAnalysis,
    allAnalyses,
    jobs,
    guidelineSummaries,
    proxyPatientId,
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
        console.error("Proxy guidelines action missing env context", {
          hasContext: !!context,
          hasCloudflare: !!context?.cloudflare,
          url: request.url,
          method: request.method,
          error: runtimeError instanceof Error ? runtimeError.message : null,
        });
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
          feature: "guidelines.recommendation",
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

      const now = new Date();
      await db
        .insert(userGuidelineSelections)
        .values({
          patientId: proxyPatient.id,
          selectedGuidelineId: guidelineId,
          selectedAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [userGuidelineSelections.patientId],
          set: {
            selectedGuidelineId: guidelineId,
            selectedAt: now,
            updatedAt: now,
          },
        });

      return data<ActionData>({ success: true, intent, guidelineId });
    }

    if (intent === "run-analysis") {
      const guidelineId = parseFormString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          { success: false, intent, error: "missing_guideline" },
          { status: 400 },
        );
      }
      try {
        const languageResolution = await resolveEffectiveAiLanguageResolution({
          request,
          user,
        });
        recordAiLanguageResolution({
          env,
          feature: "guidelines.analysis",
          userRole: user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const job = await scheduleGuidelineAnalysisJob(env, {
          patientId: proxyPatient.id,
          guidelineId,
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
          guidelineId,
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
            guidelineId,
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
            guidelineId,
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

    console.error("Proxy guidelines action error:", error);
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

export default GuidelinesPage;

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
