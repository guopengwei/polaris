import { getRuntimeEnv } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { data, href } from "react-router";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { isAdminRole, isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientProfiles } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  buildTrialShareSummary,
  getPublishedPatientTrialMatchById,
  getPublishedPatientTrialMatches,
  type TrialMatch,
} from "~/lib/services/clinical-trials.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  getProxyPatientName,
  resolveProxyContext,
} from "~/lib/services/proxy-patient.server";
import {
  loadTrialAssessmentPreview,
  type TrialAssessmentPreview,
} from "~/lib/services/trial-assessment-preview.server";
import {
  getLatestAccessibleTrialCandidateAssessmentId,
  loadLatestTrialCandidateAssessmentPresentation,
} from "~/lib/services/trial-candidate-assessment-read.server";
import {
  canRequestCurrentTrialCandidateAssessment,
  scheduleCurrentTrialCandidateAssessment,
} from "~/lib/services/trial-candidate-assessment-request.server";
import { DEFAULT_TRIAL_ASSESSMENT_LIMIT } from "~/lib/services/trial-matching/constants";
import {
  extractCountriesFromLocation,
  normalizeTrialPhase,
  phaseComparator,
} from "~/lib/services/trial-matching/view-utils";
import {
  getLatestCompletedTrialMatchingJob,
  getLatestTrialMatchingJob,
  type TrialMatchingJobSummary,
  triggerSingleTrialAssessment,
  triggerTrialMatchingJob,
} from "~/lib/services/trial-matching.worker.server";
import {
  type AssessmentPresentation,
  resolveAssessmentPresentationPermissions,
} from "~/lib/trial-candidate-assessment";
import { isClinicalTrialResultsExperienceEnabled } from "~/lib/trial-results/activation";
import { selectCandidateResultsForExperience } from "~/lib/trial-results/presentation";
import {
  resolveStagingTrialResultsQaView,
  type StagingTrialResultsQaView,
} from "~/lib/trial-results/staging-qa.server";
import { requireUser } from "~/middlewares/auth-guard";
import PatientTrialsRoute, { meta } from "~/routes/dashboard/trials";
import type { Route } from "./+types/trials";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.trials",
);

type TrialFilters = {
  countries: string[];
  decisions: string[];
  phases: string[];
};

type LoaderData = {
  trials: TrialMatch[];
  assessmentPreview?: TrialAssessmentPreview | null;
  filters: TrialFilters;
  job: TrialMatchingJobSummary | null;
  patientName: string | null;
  condition: string | null;
  proxyPatientId: string;
  analysisReportV2Enabled: boolean;
  latestCandidateAssessmentId: string | null;
  candidateAssessment: AssessmentPresentation | null;
  trialResultsQaView: StagingTrialResultsQaView | null;
  trialResultsExperienceEnabled: boolean;
  canGenerateCurrentAssessment: boolean;
};

const ASSESSMENT_LIMIT = DEFAULT_TRIAL_ASSESSMENT_LIMIT;
const SURFACE_TRIAL_LIMIT = 30;

export { meta };

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/trials", {
          proxyPatientId,
        })
      : href("/dashboard/support");

    return {
      label: t("dashboard.trials.breadcrumb"),
      to,
    };
  },
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role) && !isAdminRole(user.role)) {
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
  const [job, publishedJob] = await Promise.all([
    getLatestTrialMatchingJob(patientId),
    getLatestCompletedTrialMatchingJob(patientId),
  ]);
  const allTrials = await getPublishedPatientTrialMatches(
    patientId,
    publishedJob ? { ...publishedJob, resultSetId: publishedJob.id } : null,
  );

  const trialResultsExperienceEnabled = isClinicalTrialResultsExperienceEnabled(
    runtimeEnv ?? {},
  );
  const canGenerateCurrentAssessment =
    canRequestCurrentTrialCandidateAssessment(user.role);
  const recruitingTrials = allTrials.filter((trial) => trial.isRecruiting);
  const trials = selectCandidateResultsForExperience(
    recruitingTrials,
    trialResultsExperienceEnabled,
    SURFACE_TRIAL_LIMIT,
  );

  const countries = Array.from(
    new Set(
      trials
        .flatMap((trial) => extractCountriesFromLocation(trial.location))
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const decisions = Array.from(
    new Set(
      trials
        .map((trial) => trial.decision?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const phases = Array.from(
    new Set(
      trials
        .map((trial) => normalizeTrialPhase(trial.phase))
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort(phaseComparator);

  const [patientName, profile] = await Promise.all([
    getProxyPatientName(patientId),
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
      columns: { primaryDiagnosis: true },
    }),
  ]);
  const latestCandidateAssessmentId =
    await getLatestAccessibleTrialCandidateAssessmentId({
      patientId,
      actorRole: user.role,
    });
  const assessmentPermissions = resolveAssessmentPresentationPermissions({
    role: user.role,
    patientId,
  });
  const candidateAssessment =
    trialResultsExperienceEnabled && latestCandidateAssessmentId
      ? await loadLatestTrialCandidateAssessmentPresentation({
          patientId,
          actorRole: user.role,
          audience: "managed-patient",
          canViewSensitiveEvidence:
            assessmentPermissions.canViewSensitiveEvidence,
          canAppendDisposition: assessmentPermissions.canAppendDisposition,
        })
      : null;
  const trialResultsQaView = resolveStagingTrialResultsQaView({
    request,
    environment: runtimeEnv?.ENVIRONMENT,
    actorId: user.id,
    patientId,
    audience: "managed-patient",
  });

  return data<LoaderData>({
    trials,
    filters: { countries, decisions, phases },
    job,
    assessmentPreview: await loadTrialAssessmentPreview(runtimeEnv, job),
    patientName,
    condition: profile?.primaryDiagnosis ?? null,
    proxyPatientId,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "trial_matcher",
    ),
    latestCandidateAssessmentId,
    candidateAssessment,
    trialResultsQaView,
    trialResultsExperienceEnabled,
    canGenerateCurrentAssessment,
  });
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & {
  context: {
    cloudflare: { env: Env };
  };
}) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role) && !isAdminRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);
  const actionsT = uiCopy.dashboard.trials.actions;
  const shareSummaryCopy = uiCopy.dashboard.trials.shareSummary;
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    return data(
      { error: uiCopy.common.messages.invalidRequest },
      { status: 400 },
    );
  }

  const { proxyPatient, billingUserId } = await resolveProxyContext(
    user.id,
    proxyPatientId,
  );

  const formData = await request.formData();
  const intent = formData.get("_intent");
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  recordAiLanguageResolution({
    env: context.cloudflare?.env,
    feature: "trials",
    userRole: user.role,
    resolution: languageResolution,
  });
  const language = languageResolution.language;

  if (intent === "share-summary") {
    const selectedIds = formData.getAll("trialId").flatMap((value) =>
      String(value)
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
    );

    if (selectedIds.length === 0) {
      return data({ error: actionsT.shareSummaryError }, { status: 400 });
    }

    const publishedJob = await getLatestCompletedTrialMatchingJob(
      proxyPatient.id,
    );
    const trials = await getPublishedPatientTrialMatches(
      proxyPatient.id,
      publishedJob ? { ...publishedJob, resultSetId: publishedJob.id } : null,
    );

    try {
      const summary = buildTrialShareSummary({
        patientName: proxyPatient.name,
        patientNameFallback: uiCopy.common.labels.patient,
        copy: shareSummaryCopy,
        trials,
        selectedIds,
      });
      return data({ summary });
    } catch (error) {
      const code = error instanceof Error ? error.message : null;
      const message =
        code === "trial-selection-required"
          ? actionsT.shareSummaryError
          : code === "trial-selection-mismatch"
            ? actionsT.shareSummaryMismatch
            : actionsT.shareSummaryBuildError;
      const status =
        code === "trial-selection-required" ||
        code === "trial-selection-mismatch"
          ? 400
          : 500;
      if (status === 500) {
        logger.error("Proxy trial summary generation error", undefined, error);
      }
      return data({ error: message }, { status });
    }
  }

  if (intent === "start-trial-matching") {
    const env = context.cloudflare?.env;
    if (!env) {
      return data(
        {
          success: false,
          error: actionsT.cloudflareError,
        },
        { status: 500 },
      );
    }

    const overrideCondition = stringOrNull(formData.get("overrideCondition"));
    const overrideBiomarkers = parseList(formData.get("overrideBiomarkers"));
    const overrideMutations = parseList(formData.get("overrideMutations"));
    const overrideKeywords = parseList(formData.get("overrideKeywords"));
    const overrideNegativeKeywords = parseList(
      formData.get("overrideNegativeKeywords"),
    );
    const overrideCancerSubtype = stringOrNull(
      formData.get("overrideCancerSubtype"),
    );
    const overrideTreatmentStatus = stringOrNull(
      formData.get("overrideTreatmentStatus"),
    );
    const overrideLocation = stringOrNull(formData.get("overrideLocation"));
    type TherapyFocus =
      | "targeted"
      | "immunotherapy"
      | "cell"
      | "any"
      | undefined;
    const therapyFocusRaw = stringOrNull(formData.get("therapyFocus"));
    const therapyFocus: TherapyFocus =
      therapyFocusRaw === "targeted" ||
      therapyFocusRaw === "immunotherapy" ||
      therapyFocusRaw === "cell" ||
      therapyFocusRaw === "any"
        ? therapyFocusRaw
        : undefined;
    const strictLocation = formData.get("strictLocation") === "on";
    const searchOverrides =
      overrideCondition ||
      overrideBiomarkers.length ||
      overrideMutations.length ||
      overrideKeywords.length ||
      overrideNegativeKeywords.length ||
      overrideCancerSubtype ||
      overrideTreatmentStatus ||
      overrideLocation ||
      therapyFocus
        ? {
            condition: overrideCondition ?? undefined,
            biomarkers: overrideBiomarkers.length
              ? overrideBiomarkers
              : undefined,
            mutationKeywords: overrideMutations.length
              ? overrideMutations
              : undefined,
            keywords: overrideKeywords.length ? overrideKeywords : undefined,
            negativeKeywords: overrideNegativeKeywords.length
              ? overrideNegativeKeywords
              : undefined,
            cancerSubtype: overrideCancerSubtype ?? undefined,
            treatmentStatus: overrideTreatmentStatus ?? undefined,
            location: overrideLocation ?? undefined,
            therapyFocus,
          }
        : undefined;

    try {
      if (canRequestCurrentTrialCandidateAssessment(user.role)) {
        const result = await scheduleCurrentTrialCandidateAssessment(db, {
          patientId: proxyPatient.id,
          actorId: user.id,
          actorRole: user.role,
        });
        return data({
          success: true,
          assessmentId: result.assessmentId,
          jobId: result.jobId,
          status: result.status,
          cached: result.cached,
          assessmentFormat: "current" as const,
        });
      }
      const { jobId } = await triggerTrialMatchingJob(env, {
        patientId: proxyPatient.id,
        requestedBy: billingUserId,
        userRole: user.role,
        language,
        searchOverrides,
        strictLocation,
        assessmentLimit: ASSESSMENT_LIMIT,
      });
      return data({
        success: true,
        jobId,
        assessmentFormat: "legacy" as const,
      });
    } catch (error) {
      if (error instanceof PaymentRequiredError) {
        return data({
          success: false,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        });
      }
      logger.error(
        "Failed to request proxy trial assessment",
        undefined,
        error,
      );
      const currentAssessmentUnavailable =
        error instanceof Error &&
        error.message.startsWith("current-trial-assessment-");
      return data(
        {
          success: false,
          error: currentAssessmentUnavailable
            ? actionsT.currentAssessmentUnavailable
            : error instanceof Error
              ? error.message
              : actionsT.startMatchingError,
        },
        { status: 500 },
      );
    }
  }

  if (intent === "assess-single-trial") {
    const env = context.cloudflare?.env;
    if (!env) {
      return data(
        {
          success: false,
          error: actionsT.cloudflareError,
        },
        { status: 500 },
      );
    }

    const trialId = formData.get("trialId");
    const nctId = formData.get("nctId");

    if (typeof trialId !== "string" || !trialId) {
      return data({ error: actionsT.trialIdRequired }, { status: 400 });
    }

    if (typeof nctId !== "string" || !nctId) {
      return data({ error: actionsT.nctIdRequired }, { status: 400 });
    }

    const normalizedNctId = nctId.trim().toUpperCase();
    const publishedJob = await getLatestCompletedTrialMatchingJob(
      proxyPatient.id,
    );
    const match = await getPublishedPatientTrialMatchById(
      proxyPatient.id,
      trialId,
      publishedJob ? { ...publishedJob, resultSetId: publishedJob.id } : null,
    );
    const matchNctId = match?.nctId?.trim().toUpperCase();
    if (!match || matchNctId !== normalizedNctId) {
      return data({ error: actionsT.trialNotFound }, { status: 404 });
    }

    try {
      const { jobId } = await triggerSingleTrialAssessment(env, {
        patientId: proxyPatient.id,
        trialId: match.id,
        nctId: match.nctId,
        requestedBy: billingUserId,
        userRole: user.role,
        language,
      });
      return data({ success: true, jobId, assessedTrialId: trialId });
    } catch (error) {
      if (error instanceof PaymentRequiredError) {
        return data({
          success: false,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        });
      }
      logger.error(
        "Failed to trigger proxy single trial assessment",
        undefined,
        error,
      );
      return data(
        {
          success: false,
          error: error instanceof Error ? error.message : actionsT.assessError,
        },
        { status: 500 },
      );
    }
  }

  return data({ error: actionsT.unsupportedAction }, { status: 400 });
}

export default PatientTrialsRoute;

function parseList(value: FormDataEntryValue | null): string[] {
  if (!value || typeof value !== "string") return [];
  return value
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function stringOrNull(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
