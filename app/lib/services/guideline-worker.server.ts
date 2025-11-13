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

type GuidelineSecondOpinionResponse = {
  cached: boolean;
  report: GuidelineWorkerSecondOpinion;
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

type GuidelineWorkerSecondOpinion = {
  id: string;
  analysisRunId: string;
  patientId: string;
  guidelineId: string;
  contextHash: string;
  questionHash: string;
  questions: string[];
  report: SecondOpinionPayload | null;
  status: string;
  model: string;
  latencyMs: number;
  metadata: Record<string, unknown> | null;
  generatedAt: string | null;
  updatedAt: string | null;
};

type SecondOpinionPayload = {
  overview: string;
  keyFindings: string[];
  concerns: string[];
  recommendedActions: string[];
  questionsForOncologist: string[];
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
  input: { patientId: string; guidelineId: string; force?: boolean },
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

export async function triggerSecondOpinion(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    guidelineId: string;
    questions?: string[];
    force?: boolean;
  },
): Promise<GuidelineSecondOpinionResponse> {
  return requestGuidelineWorker<GuidelineSecondOpinionResponse>(
    env,
    "/v1/guidelines/second-opinion",
    {
      method: "POST",
      body: input,
    },
  );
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

export async function fetchSecondOpinion(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash?: string;
    questionHash?: string;
  },
): Promise<GuidelineSecondOpinionResponse> {
  const params = new URLSearchParams({
    patientId: input.patientId,
    guidelineId: input.guidelineId,
  });
  if (input.contextHash) params.set("contextHash", input.contextHash);
  if (input.questionHash) params.set("questionHash", input.questionHash);
  return requestGuidelineWorker<GuidelineSecondOpinionResponse>(
    env,
    "/v1/guidelines/second-opinion",
    { method: "GET", searchParams: params },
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

export type {
  GuidelineWorkerAnalysis,
  GuidelineWorkerSecondOpinion,
  GuidelineRecommendationResponse,
};
