import { GoogleGenAI } from "@google/genai";
import { getQueueBinding, getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { createDurableArtifactOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import {
  claimLlmJob,
  LlmJobEarlyDeliveryError,
  rescheduleLlmJob,
  terminalizeLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import { loadSnapshotByIdFromDb } from "@workers/shared/patient-snapshot";
import {
  assertLlmJobQueueMessage,
  type LlmJobQueueMessage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq } from "drizzle-orm";
import { guidelineAnalysisRuns, guidelineJobs } from "~/lib/database/schema";
import { getResponseText } from "~/lib/gemini/response";
import { createLogger } from "~/lib/observability/logger";
import { hisExportResultSchema } from "~/lib/pro-reports/his-export";
import { HIS_EXPORT_GENERATION_CONFIG, processHisExport } from "./his-export";
import {
  EDUCATION_CONTRACT_VERSION,
  PATIENT_EDUCATION_GENERATION_CONFIG,
  processPatientEducation,
} from "./patient-education";

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen" as const;
const PRO_REPORTS_LEASE_MS = 10 * 60_000;
const PRO_REPORTS_MAX_ATTEMPTS = 5;

type ProReportsWorkerEnv = Env & {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
};

type CanonicalProReportJob = {
  id: string;
  jobType: string;
  patientId: string;
  payload: string | null;
  attempt: number;
  traceId: string | null;
};

type HisExportJob = {
  id: string;
  attempt: number;
  traceId: string;
};

type HisExportPayload = {
  patientId: string;
  userId: string;
  language: string;
  guidelineJobId: string;
  snapshotId?: string;
  snapshotHash?: string;
};

type PatientEducationPayload = {
  patientId: string;
  userId: string;
  language: string;
  snapshotId?: string;
  snapshotHash?: string;
};

type ProReportPayload = HisExportPayload | PatientEducationPayload;

type ProcessHisExportJobOptions = {
  generateContent?: (prompt: string) => Promise<string>;
};

type ProcessPatientEducationJobOptions = {
  generateContent?: (prompt: string) => Promise<string>;
};

export default {
  async fetch(): Promise<Response> {
    return new Response("ok");
  },

  async queue(
    batch: MessageBatch<unknown>,
    env: ProReportsWorkerEnv,
  ): Promise<void> {
    const db = getWorkerDb(env);
    const r2 = getR2Binding(env);
    const ownerTerminalizer = createDurableArtifactOwnerTerminalizer(r2);

    for (const message of batch.messages) {
      let canonicalMessage: LlmJobQueueMessage;
      try {
        canonicalMessage = assertLlmJobQueueMessage(message.body);
      } catch {
        message.ack();
        continue;
      }

      if (canonicalMessage.worker !== "pro-reports") {
        message.ack();
        continue;
      }

      let claimed: Awaited<ReturnType<typeof claimLlmJob>>;
      try {
        claimed = await claimLlmJob(db, {
          jobId: canonicalMessage.jobId,
          worker: "pro-reports",
          traceId: canonicalMessage.traceId,
          dispatchGeneration: canonicalMessage.dispatchGeneration,
          leaseMs: PRO_REPORTS_LEASE_MS,
          ownerTerminalizer,
        });
      } catch (error) {
        if (error instanceof LlmJobEarlyDeliveryError) {
          message.retry({ delaySeconds: error.retryDelaySeconds });
          continue;
        }
        message.retry();
        continue;
      }

      if (!claimed || claimed.kind !== "claimed" || !claimed.job.traceId) {
        message.ack();
        continue;
      }

      const guard = {
        jobId: claimed.job.id,
        attempt: claimed.job.attempt,
        traceId: claimed.job.traceId,
      };

      try {
        const payload = hydrateProReportPayloadFromCanonicalJob(claimed.job);
        let resultRef: string;

        if (claimed.job.jobType === "his_export") {
          resultRef = await processHisExportJob(
            db,
            r2,
            env,
            {
              id: claimed.job.id,
              attempt: guard.attempt,
              traceId: guard.traceId,
            },
            payload as HisExportPayload,
          );
        } else if (claimed.job.jobType === "patient_education") {
          resultRef = await processPatientEducationJob(
            db,
            r2,
            env,
            {
              id: claimed.job.id,
              attempt: guard.attempt,
              traceId: guard.traceId,
            },
            payload as PatientEducationPayload,
          );
        } else {
          throw new Error(
            `UNSUPPORTED_PRO_REPORT_JOB_TYPE:${claimed.job.jobType}`,
          );
        }

        const completed = await terminalizeLlmJob(db, {
          jobId: guard.jobId,
          attempt: guard.attempt,
          traceId: guard.traceId,
          owner: ownerTerminalizer,
          outcome: { status: "completed", result: resultRef, resultRef },
        });
        if (!completed) {
          message.retry();
          continue;
        }
        message.ack();
      } catch (error) {
        const code = classifyProReportFailure(error);
        if (code.retryable && message.attempts < PRO_REPORTS_MAX_ATTEMPTS) {
          const delaySeconds = Math.min(30 * 2 ** (message.attempts - 1), 600);
          await rescheduleLlmJob(db, {
            jobId: guard.jobId,
            attempt: guard.attempt,
            traceId: guard.traceId,
            availableAt: new Date(Date.now() + delaySeconds * 1000),
            error: code.code,
          });
          message.retry({ delaySeconds });
          continue;
        }
        try {
          const failed = await terminalizeLlmJob(db, {
            jobId: guard.jobId,
            attempt: guard.attempt,
            traceId: guard.traceId,
            owner: ownerTerminalizer,
            outcome: { status: "failed", code: code.code },
          });
          if (failed) message.ack();
          else message.retry();
        } catch {
          message.retry();
        }
      }
    }
  },

  async scheduled(
    event: ScheduledEvent,
    env: ProReportsWorkerEnv,
  ): Promise<void> {
    const queue = env.PRO_REPORTS_QUEUE;
    if (!queue) {
      throw new Error("PRO_REPORTS_QUEUE binding is not configured");
    }
    const db = getWorkerDb(env);
    await recoverAndSweepLlmJobs(db, queue, {
      worker: "pro-reports",
      ownerTerminalizer: createDurableArtifactOwnerTerminalizer(
        getR2Binding(env),
      ),
      nowMs: event.scheduledTime,
    });
  },
};

export async function processHisExportJob(
  db: ReturnType<typeof getWorkerDb>,
  r2: R2Bucket,
  env: ProReportsWorkerEnv,
  job: HisExportJob,
  payload: HisExportPayload,
  options: ProcessHisExportJobOptions = {},
): Promise<string> {
  const resultKey = `pro-reports/his-export/${job.id}.json`;
  const existing = await r2.get(resultKey);
  if (existing) {
    const raw = await existing.text();
    try {
      if (hisExportResultSchema.safeParse(JSON.parse(raw)).success) {
        return resultKey;
      }
    } catch {
      // Regenerate an invalid partial artifact.
    }
  }
  const guidelineJob = await db.query.guidelineJobs.findFirst({
    where: and(
      eq(guidelineJobs.id, payload.guidelineJobId),
      eq(guidelineJobs.status, "completed"),
    ),
  });

  if (!guidelineJob) {
    throw new Error("GUIDELINE_NOT_FOUND");
  }

  if (guidelineJob.patientId !== payload.patientId) {
    throw new Error("CROSS_PATIENT_MISMATCH");
  }

  if (!guidelineJob.guidelineId) {
    throw new Error("GUIDELINE_ANALYSIS_NOT_FOUND");
  }

  const analysis = await loadGuidelineAnalysis(db, {
    resultId: guidelineJob.resultId,
    patientId: payload.patientId,
    guidelineId: guidelineJob.guidelineId,
    audience: guidelineJob.audience,
  });
  if (!analysis) {
    throw new Error("GUIDELINE_ANALYSIS_NOT_FOUND");
  }
  if (!payload.snapshotId || !payload.snapshotHash) {
    throw new Error("INVALID_HIS_EXPORT_PAYLOAD");
  }

  const snapshot = await loadSnapshotByIdFromDb(
    db,
    payload.patientId,
    payload.snapshotId,
  );
  if (!snapshot || snapshot.inputHash !== payload.snapshotHash) {
    throw new Error("SNAPSHOT_DRIFT");
  }

  const result = await processHisExport({
    guidelineAnalysis: analysis,
    patientContext: snapshot,
    language: payload.language,
    generateContent:
      options.generateContent ??
      ((prompt) =>
        generateGeminiText(env, prompt, HIS_EXPORT_GENERATION_CONFIG, false)),
  });

  await r2.put(resultKey, JSON.stringify(result));
  return resultKey;
}

export async function processPatientEducationJob(
  db: ReturnType<typeof getWorkerDb>,
  r2: R2Bucket,
  env: ProReportsWorkerEnv,
  job: HisExportJob,
  payload: PatientEducationPayload,
  options: ProcessPatientEducationJobOptions = {},
): Promise<string> {
  const resultKey = `pro-reports/patient-education/${job.id}.md`;
  const existing = await r2.get(resultKey);
  const metadata = existing?.customMetadata;
  const reusable =
    existing &&
    metadata?.contractVersion === String(EDUCATION_CONTRACT_VERSION) &&
    metadata?.completion === "STOP" &&
    metadata?.snapshotHash === payload.snapshotHash &&
    metadata?.snapshotId === payload.snapshotId &&
    Boolean((await existing.text()).trim());
  if (!reusable) {
    if (!payload.snapshotId || !payload.snapshotHash) {
      throw new Error("INVALID_PATIENT_EDUCATION_PAYLOAD");
    }
    const snapshot = await loadSnapshotByIdFromDb(
      db,
      payload.patientId,
      payload.snapshotId,
    );
    if (!snapshot || snapshot.inputHash !== payload.snapshotHash) {
      throw new Error("SNAPSHOT_DRIFT");
    }

    const result = await processPatientEducation({
      patientContext: snapshot,
      language: payload.language,
      generateContent:
        options.generateContent ??
        ((prompt) =>
          generateGeminiText(
            env,
            prompt,
            PATIENT_EDUCATION_GENERATION_CONFIG,
            false,
          )),
    });

    await r2.put(resultKey, result.markdown, {
      customMetadata: {
        contractVersion: String(result.contractVersion),
        completion: "STOP",
        status: result.status,
        snapshotHash: payload.snapshotHash,
        snapshotId: payload.snapshotId,
      },
    });
  }

  await enqueueReportPdfJob({
    queue: getQueueBinding(env, "pdf"),
    logger: createLogger("pro-reports", { jobId: job.id }),
    reportType: "patient-education",
    reportId: job.id,
    patientId: payload.patientId,
    language: payload.language,
    traceId: job.traceId,
    metadata: {
      sourceJobId: job.id,
    },
  });

  return resultKey;
}

function hydrateProReportPayloadFromCanonicalJob(
  job: CanonicalProReportJob,
): ProReportPayload {
  const payload = safeParseObject(job.payload) ?? {};
  const language =
    typeof payload.language === "string" ? payload.language : "en";
  const userId = typeof payload.userId === "string" ? payload.userId : "";
  const snapshotId =
    typeof payload.snapshotId === "string" ? payload.snapshotId : "";
  const snapshotHash =
    typeof payload.snapshotHash === "string" ? payload.snapshotHash : "";

  if (job.jobType === "his_export") {
    const guidelineJobId =
      typeof payload.guidelineJobId === "string"
        ? payload.guidelineJobId
        : undefined;
    if (!userId || !guidelineJobId || !snapshotId || !snapshotHash) {
      throw new Error("INVALID_HIS_EXPORT_PAYLOAD");
    }

    return {
      patientId: job.patientId,
      userId,
      language,
      guidelineJobId,
      snapshotId,
      snapshotHash,
    };
  }

  if (job.jobType === "patient_education") {
    if (!userId || !snapshotId || !snapshotHash) {
      throw new Error("INVALID_PATIENT_EDUCATION_PAYLOAD");
    }

    return {
      patientId: job.patientId,
      userId,
      language,
      snapshotId,
      snapshotHash,
    };
  }

  throw new Error(`UNSUPPORTED_PRO_REPORT_JOB_TYPE:${job.jobType}`);
}

async function loadGuidelineAnalysis(
  db: ReturnType<typeof getWorkerDb>,
  input: {
    resultId: string | null;
    patientId: string;
    guidelineId: string;
    audience: "patient" | "caregiver";
  },
): Promise<string | null> {
  if (!input.resultId) {
    return null;
  }

  const [analysisRun] = await db
    .select({ analysis: guidelineAnalysisRuns.analysis })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.id, input.resultId),
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.audience),
        eq(guidelineAnalysisRuns.status, "completed"),
      ),
    )
    .limit(1);

  return analysisRun?.analysis ?? null;
}

async function generateGeminiText(
  env: ProReportsWorkerEnv,
  prompt: string,
  config: Record<string, unknown>,
  enableSearch = false,
): Promise<string> {
  if (!env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const client = new GoogleGenAI({
    apiKey: env.GEMINI_API_KEY,
  });

  const response = await client.models.generateContent({
    model: env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      ...config,
      ...(enableSearch ? { tools: [{ googleSearch: {} }] } : {}),
    },
  });

  if (response.candidates?.[0]?.finishReason !== "STOP") {
    throw new Error("INCOMPLETE_GEMINI_RESPONSE");
  }
  const text = getResponseText(response).trim();
  if (!text) {
    throw new Error("EMPTY_GEMINI_RESPONSE");
  }

  return text;
}

function classifyProReportFailure(error: unknown): {
  code: string;
  retryable: boolean;
} {
  const message = error instanceof Error ? error.message : String(error);
  const terminal = [
    "INVALID_HIS_EXPORT_PAYLOAD",
    "INVALID_PATIENT_EDUCATION_PAYLOAD",
    "CROSS_PATIENT_MISMATCH",
    "GUIDELINE_NOT_FOUND",
    "GUIDELINE_ANALYSIS_NOT_FOUND",
    "PATIENT_CONTEXT_NOT_FOUND",
    "GEMINI_API_KEY is not configured",
    "UNSUPPORTED_PRO_REPORT_JOB_TYPE",
    "SNAPSHOT_DRIFT",
  ].some((code) => message.includes(code));
  return {
    code: terminal ? message : "PRO_REPORT_TRANSIENT_FAILURE",
    retryable: !terminal,
  };
}
