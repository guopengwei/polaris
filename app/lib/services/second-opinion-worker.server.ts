import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { isLlmJobRuntimeV2SecondOpinionEnabled } from "@workers/shared/llm-jobs/flags";
import { db } from "~/lib/database/db.server";
import { getSnapshotConditionLabel } from "~/lib/documents/metadata-contracts";
import type { SecondOpinionPayload } from "~/lib/second-opinion/contract";
import { ensureLatestSnapshot } from "./patient-context.server";
import { loadSnapshotByHashFromDb } from "./patient-snapshot-storage.server";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "./payment-gate.server";

type SecondOpinionWorkerResponse = {
  cached: boolean;
  report: SecondOpinionWorkerSecondOpinion;
};

type SecondOpinionWorkerSecondOpinion = {
  id: string;
  analysisRunId: string | null;
  patientId: string;
  guidelineId: string;
  contextHash: string;
  questionHash: string;
  language: string;
  questions: string[];
  report: SecondOpinionPayload | null;
  status: string;
  model: string;
  latencyMs: number;
  metadata: Record<string, unknown> | null;
  generatedAt: string | null;
  updatedAt: string | null;
};

type EnvWithSecondOpinionService = Env & {
  SECOND_OPINION_SERVICE?: Fetcher;
  API_AUTH_TOKEN?: string;
};

type SecondOpinionJobResponse = {
  jobId: string | null;
  queued: boolean;
  contextHash?: string | null;
  cached?: boolean;
};

type SecondOpinionRequestInit = {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  searchParams?: URLSearchParams | Record<string, string | null | undefined>;
};

export async function triggerSecondOpinion(
  env: EnvWithSecondOpinionService,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash?: string;
    questions?: string[];
    force?: boolean;
    language?: string;
  },
): Promise<SecondOpinionWorkerResponse> {
  return requestSecondOpinionWorker<SecondOpinionWorkerResponse>(
    env,
    "/v1/guidelines/second-opinion",
    {
      method: "POST",
      body: input,
    },
  );
}

export type SecondOpinionJobWithPaymentResponse = SecondOpinionJobResponse & {
  paymentRecordId: string | null;
};

export async function enqueueSecondOpinionJobWithReservedPayment(
  env: EnvWithSecondOpinionService,
  input: {
    jobId: string;
    patientId: string;
    guidelineId: string;
    contextHash?: string;
    questions?: string[];
    force?: boolean;
    language?: string;
    recoveryDeadLetterId?: string;
    recoveryOriginalJobId?: string;
  },
): Promise<SecondOpinionJobResponse> {
  return requestSecondOpinionWorker<SecondOpinionJobResponse>(
    env,
    "/v1/guidelines/jobs/second-opinion",
    {
      method: "POST",
      body: input,
    },
  );
}

export async function scheduleSecondOpinionJob(
  env: EnvWithSecondOpinionService,
  input: {
    patientId: string;
    guidelineId: string;
    userId: string;
    userRole: string;
    contextHash?: string;
    questions?: string[];
    force?: boolean;
    language?: string;
  },
): Promise<SecondOpinionJobWithPaymentResponse> {
  let contextHash = input.contextHash;
  let guidelineId = input.guidelineId;
  const grounded = env.GROUNDED_EVIDENCE_V1_SECOND_OPINION === "true";
  const canonical = isLlmJobRuntimeV2SecondOpinionEnabled(env);
  if (canonical || grounded) {
    const snapshot = contextHash
      ? await loadSnapshotByHashFromDb(db, input.patientId, contextHash)
      : await ensureLatestSnapshot(db, input.patientId);
    if (!snapshot) throw new Error("analysis_source_manifest_required");
    contextHash = canonical
      ? requireSnapshotLineage(input.patientId, snapshot).contextHash
      : snapshot.inputHash;
    if (grounded) {
      const condition = getSnapshotConditionLabel(snapshot.metadata);
      if (!condition) throw new Error("condition_confirmation_required");
      guidelineId = condition;
    }
  }
  const jobId = crypto.randomUUID();
  let paymentRecordId: string | null = null;
  try {
    const paymentResult = await processJobPayment(
      input.userId,
      input.userRole,
      jobId,
      "second_opinion",
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    paymentRecordId = paymentResult.paymentRecordId;

    const result = await enqueueSecondOpinionJobWithReservedPayment(env, {
      jobId,
      patientId: input.patientId,
      guidelineId,
      contextHash,
      questions: input.questions,
      force: input.force,
      language: input.language,
    });

    if (paymentRecordId && (!result.queued || result.cached)) {
      await refundPaymentRecord(
        paymentRecordId,
        result.cached ? "second_opinion_cached" : "second_opinion_reused",
      );
      return { ...result, paymentRecordId: null };
    }

    return { ...result, paymentRecordId };
  } catch (error) {
    if (paymentRecordId) {
      await refundPaymentRecord(paymentRecordId, "second_opinion_error");
    }
    throw error;
  }
}

export async function fetchSecondOpinion(
  env: EnvWithSecondOpinionService,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash?: string;
    questionHash?: string;
  },
): Promise<SecondOpinionWorkerResponse> {
  const params = new URLSearchParams({
    patientId: input.patientId,
    guidelineId: input.guidelineId,
  });
  if (input.contextHash) params.set("contextHash", input.contextHash);
  if (input.questionHash) params.set("questionHash", input.questionHash);
  return requestSecondOpinionWorker<SecondOpinionWorkerResponse>(
    env,
    "/v1/guidelines/second-opinion",
    {
      method: "GET",
      searchParams: params,
    },
  );
}

async function requestSecondOpinionWorker<T>(
  env: EnvWithSecondOpinionService,
  path: string,
  init: SecondOpinionRequestInit,
): Promise<T> {
  const binding = env.SECOND_OPINION_SERVICE;
  if (!binding) {
    throw new Error("SECOND_OPINION_SERVICE binding is not configured");
  }
  const apiToken = env.API_AUTH_TOKEN;
  if (!apiToken) {
    throw new Error("API_AUTH_TOKEN is not configured");
  }
  const url = new URL(path, "https://second-opinion.internal");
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
      `Second opinion worker responded with ${response.status}: ${text}`,
    );
  }
  return (await response.json()) as T;
}

export type { SecondOpinionWorkerResponse, SecondOpinionWorkerSecondOpinion };

export { PaymentRequiredError };
