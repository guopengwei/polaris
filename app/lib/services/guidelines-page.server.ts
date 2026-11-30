import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, eq, ne, sql } from "drizzle-orm";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, redirect } from "react-router";
import {
  extractRecommendationResultsFromPayload,
  type GuidelineRecommendation,
} from "~/components/dashboard/guidelines/guideline-report-utils";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { isPatientRole } from "~/lib/constants/roles";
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
import {
  ensureLatestSnapshot,
  getSnapshotDataHash,
} from "~/lib/services/patient-context.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import { recordUxEvent } from "~/lib/services/ux-analytics.server";
import { parseFormString } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";

const logger = /* @__PURE__ */ createLogger("guidelines-page");

export type GuidelinesLoaderData = {
  patient: { name: string | null };
  hasLanguageMismatchData: boolean;
  snapshotHash: string | null;
  latestSnapshotDataHash: string | null;
  latestSnapshotDocumentCount: number | null;
  analysisSnapshotDocumentCount: number | null;
  analysisSnapshotDataHash: string | null;
  selectedGuidelineId: string | null;
  guidelineSelectionState:
    | "selected"
    | "pending"
    | "review_required"
    | "unavailable";
  selectedGuidelineReference: NccnGuidelineView | null;
  currentAnalysis: GuidelineAnalysisView | null;
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  guidelineSummaries: NccnGuidelineSummary[];
  analysisReportV2Enabled: boolean;
};

export type GuidelinesActionData =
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

export type GuidelinesRouteLoaderContext = {
  cloudflare: {
    env: Env;
  };
};

export async function loadGuidelinesPage({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;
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

  // Start independent D1 reads early and keep them as separate promises.
  const selectionPromise = db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, user.id))
    .limit(1);
  const allAnalysesPromise = fetchGuidelineAnalyses(user.id, {
    language: aiLanguage,
  });
  const jobsPromise = fetchGuidelineJobs(user.id, { language: aiLanguage });
  const snapshotPromise = ensureLatestSnapshot(db, user.id, {
    language: aiLanguage,
  });
  const hasMismatchRunsPromise = db
    .select({ one: sql<number>`1` })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, user.id),
        eq(guidelineAnalysisRuns.audience, "patient"),
        ne(
          sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
          aiLanguage,
        ),
      ),
    )
    .limit(1)
    .then((rows) => rows.length > 0);
  const hasMismatchJobsPromise = db
    .select({ one: sql<number>`1` })
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, user.id),
        eq(guidelineJobs.audience, "patient"),
        ne(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          aiLanguage,
        ),
      ),
    )
    .limit(1)
    .then((rows) => rows.length > 0);

  const [selection, allAnalyses] = await Promise.all([
    selectionPromise,
    allAnalysesPromise,
  ]);

  const storedSelectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;
  const automaticSelection = storedSelectedGuidelineId
    ? null
    : await resolvePatientGuidelineSelection(
        db,
        user.id,
        aiLanguage,
        (await snapshotPromise)?.inputHash,
      );
  const guidelineSelectionState = automaticSelection?.state ?? "selected";
  const selectedGuidelineId = storedSelectedGuidelineId
    ? (resolveNccnGuidelineId(storedSelectedGuidelineId) ??
      storedSelectedGuidelineId)
    : (automaticSelection?.guidelineId ?? null);
  const selectedGuidelineReference = selectedGuidelineId
    ? getNccnGuidelineReference(selectedGuidelineId)
    : null;

  // Get current analysis for selected guideline
  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find(
        (a) =>
          a.guidelineId === selectedGuidelineId ||
          a.guidelineId === storedSelectedGuidelineId,
      ) ?? null)
    : null;

  const analysisSnapshotPromise = currentAnalysis?.contextHash
    ? db.query.patientContextSnapshots.findFirst({
        where: and(
          eq(patientContextSnapshots.patientId, user.id),
          eq(patientContextSnapshots.inputHash, currentAnalysis.contextHash),
        ),
      })
    : Promise.resolve(null);

  // Compute the latest snapshot hash used for guideline jobs so the UI can
  // associate pending jobs with the correct context.
  const [jobs, snapshot, hasMismatchRuns, hasMismatchJobs, analysisSnapshot] =
    await Promise.all([
      jobsPromise,
      snapshotPromise,
      hasMismatchRunsPromise,
      hasMismatchJobsPromise,
      analysisSnapshotPromise,
    ]);
  const hasLanguageMismatchData = hasMismatchRuns || hasMismatchJobs;
  const snapshotHash = snapshot?.inputHash ?? null;
  const latestSnapshotDataHash = getSnapshotDataHash(
    snapshot?.metadata ?? null,
  );
  const latestSnapshotDocumentCount = snapshot?.documentCount ?? null;

  let analysisSnapshotDocumentCount: number | null = null;
  let analysisSnapshotDataHash: string | null = null;
  if (currentAnalysis?.contextHash) {
    if (snapshot && snapshot.inputHash === currentAnalysis.contextHash) {
      analysisSnapshotDocumentCount = snapshot.documentCount;
      analysisSnapshotDataHash = latestSnapshotDataHash;
    } else {
      analysisSnapshotDocumentCount = analysisSnapshot?.documentCount ?? null;
      analysisSnapshotDataHash = getSnapshotDataHash(
        analysisSnapshot?.metadata ?? null,
      );
    }
  }

  return data<GuidelinesLoaderData>({
    patient: { name: user.name ?? null },
    hasLanguageMismatchData,
    snapshotHash,
    latestSnapshotDataHash,
    latestSnapshotDocumentCount,
    analysisSnapshotDocumentCount,
    analysisSnapshotDataHash,
    selectedGuidelineId,
    guidelineSelectionState,
    selectedGuidelineReference,
    currentAnalysis,
    allAnalyses,
    jobs,
    guidelineSummaries,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "guideline",
    ),
  });
}

export async function handleGuidelinesPageAction({
  request,
  context,
}: ActionFunctionArgs & { context: GuidelinesRouteLoaderContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  try {
    const { user } = await requireUser(request);
    if (!isPatientRole(user.role)) {
      throw redirect("/dashboard/support");
    }

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        logger.error(
          "Guidelines action missing env context",
          {
            hasContext: !!context,
            hasCloudflare: !!context?.cloudflare,
            method: request.method,
          },
          runtimeError,
        );
        return data<GuidelinesActionData>(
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
          patientId: user.id,
          userId: user.id,
          userRole: user.role,
          language,
        });

        if (scheduled.cached && scheduled.result) {
          const cachedRecommendations = extractRecommendationResultsFromPayload(
            scheduled.result,
          );
          return data<GuidelinesActionData>({
            success: true,
            intent,
            recommendations: cachedRecommendations,
            jobId: scheduled.jobId,
            queued: false,
            cached: true,
          });
        }

        return data<GuidelinesActionData>({
          success: true,
          intent,
          recommendations: [],
          jobId: scheduled.jobId,
          queued: scheduled.queued,
          cached: scheduled.cached,
        });
      } catch (_error) {
        if (_error instanceof PaymentRequiredError) {
          return data<GuidelinesActionData>(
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
        return data<GuidelinesActionData>(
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
        return data<GuidelinesActionData>(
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
          patientId: user.id,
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

      return data<GuidelinesActionData>({
        success: true,
        intent,
        guidelineId: canonicalGuidelineId,
      });
    }

    if (intent === "run-analysis") {
      const guidelineId = parseFormString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<GuidelinesActionData>(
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
          feature: "guidelines.analysis",
          userRole: user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const job = await scheduleGuidelineAnalysisJob(env, {
          patientId: user.id,
          guidelineId: canonicalGuidelineId,
          userId: user.id,
          userRole: user.role,
          force: formData.get("force") === "1",
          language,
        });
        await recordUxEvent({
          event: "guidelines_run_requested",
        });
        return data<GuidelinesActionData>({
          success: true,
          intent,
          guidelineId: canonicalGuidelineId,
          jobId: job.jobId,
          queued: job.queued,
          cached: job.cached,
        });
      } catch (analysisError) {
        if (analysisError instanceof PaymentRequiredError) {
          return data<GuidelinesActionData>({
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
        return data<GuidelinesActionData>(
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

    return data<GuidelinesActionData>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    // Re-throw redirect responses
    if (error instanceof Response) {
      throw error;
    }

    logger.error("Guidelines action error", undefined, error);
    return data<GuidelinesActionData>(
      {
        success: false,
        error:
          error instanceof Error ? error.message : uiCopy.errors.unexpected,
      },
      { status: 500 },
    );
  }
}
