import { getRuntimeEnv } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { BookOpenCheckIcon } from "lucide-react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useLoaderData } from "react-router";
import { CaregiverGuidelinesContent } from "~/components/guideline/CaregiverGuidelinesContent";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Card, CardContent } from "~/components/ui/card";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { db } from "~/lib/database/db.server";
import { userGuidelineSelections } from "~/lib/database/schema";
import type {
  NccnGuidelineSummary,
  NccnGuidelineView,
} from "~/lib/guidelines/nccn-data.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import {
  type EffectiveAiLanguageResolution,
  resolveEffectiveAiLanguageResolution,
} from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import {
  resolveLanguagePreference,
  resolveRequestLanguage,
} from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
import {
  fetchGuidelineAnalyses,
  fetchGuidelineJobs,
  type GuidelineAnalysisView,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { resolvePatientGuidelineSelection } from "~/lib/services/guideline-selection.server";
import {
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import {
  getUserLanguage,
  getUserLanguagePreference,
} from "~/lib/services/user-language.server";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.support.patients.$patientId.guidelines",
);

type LoaderData = {
  patientId: string;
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
  allAnalyses: GuidelineAnalysisView[];
  jobs: GuidelineJobView[];
  canManage: boolean;
  guidelineSummaries: NccnGuidelineSummary[];
  analysisReportV2Enabled: boolean;
};

type ActionData =
  | {
      success: true;
      intent: "get-suggestions";
      recommendations: GuidelineRecommendation[];
      jobId?: string;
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
    }
  | {
      success: false;
      intent?: string;
      error: string;
    };

type GuidelineRecommendation = {
  guidelineId: string;
  rationale: string;
  confidence: number;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "guidelines",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "guidelines",
  });

  const [patientLanguageResolution, supportLanguageResolution] =
    await Promise.all([
      resolveSupportPatientAiLanguage(request, patientId),
      resolveEffectiveAiLanguageResolution({ request, user: context.user }),
    ]);
  const patientAiLanguage = patientLanguageResolution.language;
  const supportAiLanguage = supportLanguageResolution.language;
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  // Get patient's selected guideline
  const selection = await db
    .select()
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, patientId))
    .limit(1);

  const {
    getNccnGuidelineReference,
    getNccnGuidelineSummaries,
    resolveNccnGuidelineId,
  } = await import("~/lib/guidelines/nccn.server");
  const storedSelectedGuidelineId = selection[0]?.selectedGuidelineId ?? null;
  const automaticSelection = storedSelectedGuidelineId
    ? null
    : await resolvePatientGuidelineSelection(db, patientId, patientAiLanguage);
  const guidelineSelectionState = automaticSelection?.state ?? "selected";
  const selectedGuidelineId = storedSelectedGuidelineId
    ? (resolveNccnGuidelineId(storedSelectedGuidelineId) ??
      storedSelectedGuidelineId)
    : (automaticSelection?.guidelineId ?? null);

  // Get all analyses and jobs for this patient
  const allAnalyses = await fetchGuidelineAnalyses(patientId, {
    language: patientAiLanguage,
    audience: "all",
  });
  const jobs = await fetchGuidelineJobs(patientId, {
    language: patientAiLanguage,
    audience: "all",
  });

  // Get current analysis for selected guideline
  const currentAnalysis = selectedGuidelineId
    ? (allAnalyses.find(
        (a) =>
          a.guidelineId === selectedGuidelineId ||
          a.guidelineId === storedSelectedGuidelineId,
      ) ?? null)
    : null;

  const guidelineSummaries = getNccnGuidelineSummaries();
  const selectedGuidelineReference = selectedGuidelineId
    ? getNccnGuidelineReference(selectedGuidelineId)
    : null;

  return data<LoaderData>({
    patientId,
    patientAiLanguage,
    supportAiLanguage,
    selectedGuidelineId,
    guidelineSelectionState,
    selectedGuidelineReference,
    currentAnalysis,
    allAnalyses,
    jobs,
    canManage: context.canManage,
    guidelineSummaries,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "guideline",
    ),
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);

  try {
    const env = getRuntimeEnv();
    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "get-suggestions") {
      // Require manage permission to trigger AI jobs
      const context = await ensureFeatureAccess({
        request,
        patientId,
        feature: "guidelines",
        requireManage: true,
      });

      try {
        const languageResolution = await resolveSupportPatientAiLanguage(
          request,
          patientId,
        );
        recordAiLanguageResolution({
          env,
          feature: "guidelines.recommendation.support",
          userRole: context.user.role,
          resolution: languageResolution,
        });
        const language = languageResolution.language;
        const result = await withAuditLog(
          {
            context,
            action: "trigger_guideline_recommendation",
            resourceType: "guideline",
            metadata: { language },
          },
          async () => {
            return await scheduleGuidelineRecommendationJob(env, {
              patientId,
              userId: context.user.id,
              userRole: context.user.role,
              language,
            });
          },
        );

        if (result.cached && result.result) {
          const cachedRecommendations = extractRecommendationResultsFromPayload(
            result.result,
          );
          return data<ActionData>({
            success: true,
            intent: "get-suggestions",
            recommendations: cachedRecommendations,
            jobId: result.jobId,
          });
        }

        return data<ActionData>({
          success: true,
          intent: "get-suggestions",
          recommendations: [],
          jobId: result.jobId,
        });
      } catch (_error) {
        const message =
          _error instanceof Error ? _error.message : "unknown_error";
        const isSnapshotError =
          message.includes("snapshot_missing") ||
          message.includes("context snapshot");
        return data<ActionData>(
          {
            success: false,
            intent: "get-suggestions",
            error: isSnapshotError
              ? uiCopy.dashboard.guidelines.selection.dialog
                  .snapshotMissingError
              : uiCopy.dashboard.guidelines.selection.dialog.genericError,
          },
          { status: 500 },
        );
      }
    }

    if (intent === "select-guideline") {
      // Require manage permission to select guideline
      const context = await ensureFeatureAccess({
        request,
        patientId,
        feature: "guidelines",
        requireManage: true,
      });

      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          {
            success: false,
            intent: "select-guideline",
            error: "missing_guideline",
          },
          { status: 400 },
        );
      }
      const { resolveNccnGuidelineId } = await import(
        "~/lib/guidelines/nccn.server"
      );
      const canonicalGuidelineId =
        resolveNccnGuidelineId(guidelineId) ?? guidelineId;

      await withAuditLog(
        {
          context,
          action: "select_guideline",
          resourceType: "guideline",
          resourceId: canonicalGuidelineId,
        },
        async () => {
          const now = new Date();
          await db
            .insert(userGuidelineSelections)
            .values({
              patientId,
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
        },
      );

      return data<ActionData>({
        success: true,
        intent: "select-guideline",
        guidelineId: canonicalGuidelineId,
      });
    }

    if (intent === "run-analysis") {
      // Require manage permission to run analysis
      const context = await ensureFeatureAccess({
        request,
        patientId,
        feature: "guidelines",
        requireManage: true,
      });

      const guidelineId = parseString(formData.get("guidelineId"));
      if (!guidelineId) {
        return data<ActionData>(
          {
            success: false,
            intent: "run-analysis",
            error: "missing_guideline",
          },
          { status: 400 },
        );
      }
      const { resolveNccnGuidelineId } = await import(
        "~/lib/guidelines/nccn.server"
      );
      const canonicalGuidelineId =
        resolveNccnGuidelineId(guidelineId) ?? guidelineId;

      const languageResolution = await resolveSupportPatientAiLanguage(
        request,
        patientId,
      );
      recordAiLanguageResolution({
        env,
        feature: "guidelines.analysis.support",
        userRole: context.user.role,
        resolution: languageResolution,
      });
      const language = languageResolution.language;

      const job = await withAuditLog(
        {
          context,
          action: "trigger_guideline_analysis",
          resourceType: "guideline",
          resourceId: canonicalGuidelineId,
          metadata: { language },
        },
        async () => {
          return await scheduleGuidelineAnalysisJob(env, {
            patientId,
            guidelineId: canonicalGuidelineId,
            audience: "caregiver",
            userId: context.user.id,
            userRole: context.user.role,
            force: formData.get("force") === "1",
            language,
          });
        },
      );

      return data<ActionData>({
        success: true,
        intent: "run-analysis",
        guidelineId: canonicalGuidelineId,
        jobId: job.jobId,
      });
    }

    return data<ActionData>(
      { success: false, error: "unknown_intent" },
      { status: 400 },
    );
  } catch (error) {
    // Re-throw redirect responses
    if (error instanceof Response) {
      throw error;
    }

    logger.error("Guidelines action error", undefined, error);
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

export default function SupportPatientGuidelinesRoute() {
  const {
    patientId,
    patientAiLanguage,
    supportAiLanguage,
    selectedGuidelineId,
    guidelineSelectionState,
    selectedGuidelineReference,
    currentAnalysis,
    jobs,
    canManage,
    guidelineSummaries,
    analysisReportV2Enabled,
  } = useLoaderData<typeof loader>();
  const { supportWorkspace } = useTranslations();
  const t = supportWorkspace.guidelines;

  return (
    <div className="space-y-6">
      {!canManage && (
        <Alert>
          <AlertTitle>{t.viewOnlyTitle}</AlertTitle>
          <AlertDescription>{t.viewOnlyDescription}</AlertDescription>
        </Alert>
      )}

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
            patientId={patientId}
            patientAiLanguage={patientAiLanguage}
            supportAiLanguage={supportAiLanguage}
            selectedGuidelineId={selectedGuidelineId}
            guidelineSelectionState={guidelineSelectionState}
            selectedGuidelineReference={selectedGuidelineReference}
            currentAnalysis={currentAnalysis}
            jobs={jobs}
            canManage={canManage}
            guidelineSummaries={guidelineSummaries}
            analysisReportV2Enabled={analysisReportV2Enabled}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function parseString(value: FormDataEntryValue | null): string | null {
  if (typeof value === "string") return value;
  return null;
}

async function resolveSupportPatientAiLanguage(
  request: Request,
  patientId: string,
): Promise<EffectiveAiLanguageResolution> {
  const [requestResolution, storedPreference, language] = await Promise.all([
    resolveRequestLanguage(request),
    getUserLanguagePreference(patientId),
    getUserLanguage(patientId),
  ]);
  const effectiveSource = storedPreference ? "stored" : "default";

  return {
    ...resolveLanguagePreference(language, effectiveSource),
    requestLanguage: requestResolution.effectiveLanguage,
    requestSource: requestResolution.source,
    storedPreference,
    effectiveSource,
  };
}

function extractRecommendationResultsFromPayload(
  payload: unknown,
): GuidelineRecommendation[] {
  if (!payload || typeof payload !== "object") return [];
  if ("recommendations" in payload && Array.isArray(payload.recommendations)) {
    return payload.recommendations;
  }
  return [];
}
