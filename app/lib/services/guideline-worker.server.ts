import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
  updateJobPaymentRecord,
} from "./payment-gate.server";

type GuidelineRecommendationResponse = {
  patientId: string;
  contextHash: string;
  recommendations: Array<{
    guidelineId: string;
    rationale: string;
    confidence: number;
  }>;
};

type GuidelineAnalysisResponse = {
  cached: boolean;
  run: GuidelineWorkerAnalysis;
};

type GuidelineWorkerAnalysis = {
  id: string;
  patientId: string;
  guidelineId: string;
  contextHash: string;
  snapshotId: string;
  summary: string | null;
  sections: GuidelineAnalysisPayload | null;
  analysis: GuidelineAnalysisPayload | null;
  status: string;
  model: string;
  latencyMs: number;
  metadata: Record<string, unknown> | null;
  generatedAt: string | null;
  updatedAt: string | null;
};

type GuidelineAnalysisPayload = {
  overallAssessment?:
    | "compliant"
    | "partially_compliant"
    | "non_compliant"
    | "needs_attention"
    | "unable_to_assess";
  complianceScore?: number;
  summary?: string;
  recommendations?: string[];
  gaps?: string[];
  education?: string[];
};

type EnvWithGuidelineService = Env & {
  GUIDELINE_SERVICE?: Fetcher;
  API_AUTH_TOKEN?: string;
};

type GuidelineJobResponse = {
  jobId: string;
  queued: boolean;
  cached?: boolean;
  contextHash?: string | null;
  result?: unknown;
};

type GuidelineRequestInit = {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  searchParams?: URLSearchParams | Record<string, string | null | undefined>;
};

export async function requestGuidelineRecommendations(
  env: EnvWithGuidelineService,
  patientId: string,
  init?: { signal?: AbortSignal },
): Promise<GuidelineRecommendationResponse> {
  return requestGuidelineWorker<GuidelineRecommendationResponse>(
    env,
    "/v1/guidelines/recommend",
    {
      method: "POST",
      body: { patientId },
      signal: init?.signal,
    },
  );
}

export async function triggerGuidelineAnalysis(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    guidelineId: string;
    force?: boolean;
    language?: string;
  },
): Promise<GuidelineAnalysisResponse> {
  return requestGuidelineWorker<GuidelineAnalysisResponse>(
    env,
    "/v1/guidelines/analyze",
    {
      method: "POST",
      body: input,
    },
  );
}

export type GuidelineJobWithPaymentResponse = GuidelineJobResponse & {
  paymentRecordId: string | null;
};

export async function scheduleGuidelineRecommendationJob(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    userId: string;
    userRole: string;
    limit?: number;
    language?: string;
  },
): Promise<GuidelineJobWithPaymentResponse> {
  let paymentRecordId: string | null = null;
  try {
    const paymentResult = await processJobPayment(
      input.userId,
      input.userRole,
      null,
      "guideline_recommendation",
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    paymentRecordId = paymentResult.paymentRecordId;

    const result = await requestGuidelineWorker<GuidelineJobResponse>(
      env,
      "/v1/guidelines/jobs/recommend",
      {
        method: "POST",
        body: {
          patientId: input.patientId,
          limit: input.limit,
          language: input.language,
        },
      },
    );

    if (paymentRecordId && (!result.queued || result.cached)) {
      await refundPaymentRecord(
        paymentRecordId,
        "guideline_recommendation_cached",
      );
      return { ...result, paymentRecordId: null };
    }

    if (paymentRecordId && result.jobId) {
      await updateJobPaymentRecord(paymentRecordId, {
        jobId: result.jobId,
      });
    }

    return { ...result, paymentRecordId };
  } catch (error) {
    if (paymentRecordId) {
      await refundPaymentRecord(
        paymentRecordId,
        "guideline_recommendation_error",
      );
    }
    throw error;
  }
}

export async function scheduleGuidelineAnalysisJob(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    guidelineId: string;
    userId: string;
    userRole: string;
    force?: boolean;
    language?: string;
  },
): Promise<GuidelineJobWithPaymentResponse> {
  let paymentRecordId: string | null = null;
  try {
    const paymentResult = await processJobPayment(
      input.userId,
      input.userRole,
      null,
      "guideline_analysis",
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    paymentRecordId = paymentResult.paymentRecordId;

    const result = await requestGuidelineWorker<GuidelineJobResponse>(
      env,
      "/v1/guidelines/jobs/analyze",
      {
        method: "POST",
        body: {
          patientId: input.patientId,
          guidelineId: input.guidelineId,
          force: input.force,
          language: input.language,
        },
      },
    );

    if (paymentRecordId && result.jobId) {
      await updateJobPaymentRecord(paymentRecordId, {
        jobId: result.jobId,
      });
    }

    return { ...result, paymentRecordId };
  } catch (error) {
    if (paymentRecordId) {
      await refundPaymentRecord(paymentRecordId, "guideline_analysis_error");
    }
    throw error;
  }
}

export async function fetchGuidelineAnalysis(
  env: EnvWithGuidelineService,
  input: { patientId: string; guidelineId: string; contextHash?: string },
): Promise<GuidelineAnalysisResponse> {
  const params = new URLSearchParams({
    patientId: input.patientId,
    guidelineId: input.guidelineId,
  });
  if (input.contextHash) {
    params.set("contextHash", input.contextHash);
  }
  return requestGuidelineWorker<GuidelineAnalysisResponse>(
    env,
    "/v1/guidelines/analysis",
    {
      method: "GET",
      searchParams: params,
    },
  );
}

async function requestGuidelineWorker<T>(
  env: EnvWithGuidelineService,
  path: string,
  init: GuidelineRequestInit,
): Promise<T> {
  const binding = env.GUIDELINE_SERVICE;
  if (!binding) {
    throw new Error("GUIDELINE_SERVICE binding is not configured");
  }
  const apiToken = env.API_AUTH_TOKEN;
  if (!apiToken) {
    throw new Error("API_AUTH_TOKEN is not configured");
  }
  const url = new URL(path, "https://guideline.internal");
  if (init.searchParams) {
    const params =
      init.searchParams instanceof URLSearchParams
        ? init.searchParams
        : new URLSearchParams();
    if (!(init.searchParams instanceof URLSearchParams)) {
      for (const [key, value] of Object.entries(init.searchParams)) {
        if (value != null) params.set(key, value);
      }
    }
    url.search = params.toString();
  }
  const headers = new Headers();
  headers.set("x-api-key", apiToken);
  if (init.body) {
    headers.set("content-type", "application/json");
  }
  const response = await binding.fetch(url.toString(), {
    method: init.method ?? "GET",
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Guideline worker responded with ${response.status}: ${text}`,
    );
  }
  return (await response.json()) as T;
}

export type { GuidelineWorkerAnalysis, GuidelineRecommendationResponse };

export { PaymentRequiredError };
