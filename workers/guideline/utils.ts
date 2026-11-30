import { resolveCaregiverGuideContent } from "@workers/shared/guideline-content";
import { isLlmJobRuntimeV2GuidelineEnabled } from "@workers/shared/llm-jobs/flags";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import type { GuidelineAnalysisAudience } from "~/lib/guideline/contract";
import type { GuidelineSchedulingOutcome } from "~/lib/services/run-all-outcome";
import type { GuidelineWorkerEnv } from "./shared";

export type LanguageContext = {
  languageRequest?: string | null;
  languageRequestSource?: string | null;
  languageStoredPreference?: string | null;
  languageEffectiveSource?: string | null;
};

export type GuidelineScheduleJobResult = {
  id: string;
  contextHash: string | null;
  cached: boolean;
  queued: boolean;
  outcome: GuidelineSchedulingOutcome;
  result?: unknown;
};

export const DEFAULT_RECOMMENDATION_LIMIT = 5;
export const GUIDELINE_QUEUE_NAME = "polaris-guideline";
export const GUIDELINE_RUNTIME_V2_RETRY_DELAY_SECONDS = 15;
export const GUIDELINE_RUNTIME_V2_LEASE_MS = 10 * 60_000;

export function normalizeGuidelineAudience(
  value: unknown,
): GuidelineAnalysisAudience {
  return value === "caregiver" ? "caregiver" : "patient";
}

export function normalizeSuppliedJobId(
  jobId: string | undefined,
): string | undefined {
  const normalized = jobId?.trim();
  return normalized ? normalized : undefined;
}

export function resolveCaregiverGuideContentForAudience(
  audience: GuidelineAnalysisAudience,
): string | undefined {
  return audience === "caregiver" ? resolveCaregiverGuideContent() : undefined;
}

export function boundRecommendationLimit(limit: number): number {
  return Math.max(1, Math.min(Math.trunc(limit), DEFAULT_RECOMMENDATION_LIMIT));
}

export function isGuidelineRuntimeV2Enabled(env: GuidelineWorkerEnv): boolean {
  return isLlmJobRuntimeV2GuidelineEnabled(env);
}

export function normalizeOptionalGuidelineLanguage(language?: string): string {
  return normalizeQueueLanguage(language);
}
