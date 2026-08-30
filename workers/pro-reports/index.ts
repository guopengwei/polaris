import { GoogleGenAI } from "@google/genai";
import { getQueueBinding, getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import {
  claimLlmJob,
  completeLlmJob,
  failLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import { createLogger } from "@workers/shared/logger";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertLlmJobQueueMessage,
  type LlmJobQueueMessage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq } from "drizzle-orm";
import { guidelineAnalysisRuns, guidelineJobs } from "~/lib/database/schema";
import { getResponseText } from "~/lib/gemini/response";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { HIS_EXPORT_GENERATION_CONFIG, processHisExport } from "./his-export";
import {
  PATIENT_EDUCATION_GENERATION_CONFIG,
  processPatientEducation,
} from "./patient-education";

const DEFAULT_GEMINI_MODEL = "gemini-3.7-flash" as const;
const PRO_REPORTS_LEASE_MS = 10 * 60_000;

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
};

type PatientEducationPayload = {
  patientId: string;
  userId: string;
  language: string;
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

      const claimed = await claimLlmJob(db, {
        jobId: canonicalMessage.jobId,
        worker: "pro-reports",
        traceId: canonicalMessage.traceId,
        dispatchGeneration: canonicalMessage.dispatchGeneration,
        leaseMs: PRO_REPORTS_LEASE_MS,
      });

      if (!claimed?.job.traceId) {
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

        const completed = await completeLlmJob(db, {
          jobId: guard.jobId,
          attempt: guard.attempt,
          traceId: guard.traceId,
          resultRef,
        });

        if (completed) {
          await finalizeJobPayment(
            db,
            guard.jobId,
            toServiceType(claimed.job.jobType),
            true,
          );
        }
      } catch (error) {
        const failed = await failLlmJob(db, {
          jobId: guard.jobId,
          attempt: guard.attempt,
          traceId: guard.traceId,
          error: error instanceof Error ? error.message : String(error),
        });

        if (failed) {
          await finalizeJobPayment(
            db,
            guard.jobId,
            toServiceType(claimed.job.jobType),
            false,
          );
        }
      }

      message.ack();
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

  const snapshot = await ensureLatestSnapshot(db, payload.patientId);
  if (!snapshot) {
    throw new Error("PATIENT_CONTEXT_NOT_FOUND");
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

  const resultKey = `pro-reports/his-export/${job.id}.json`;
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
  const snapshot = await ensureLatestSnapshot(db, payload.patientId);
  if (!snapshot) {
    throw new Error("PATIENT_CONTEXT_NOT_FOUND");
  }

  const result = await processPatientEducation({
    patientContext: snapshot,
    language: payload.language,
    generateContent:
      options.generateContent ??
      ((prompt) =>
        generateGeminiText(env, prompt, PATIENT_EDUCATION_GENERATION_CONFIG)),
  });

  const resultKey = `pro-reports/patient-education/${job.id}.md`;
  await r2.put(resultKey, result.markdown);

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

  if (job.jobType === "his_export") {
    const guidelineJobId =
      typeof payload.guidelineJobId === "string"
        ? payload.guidelineJobId
        : undefined;
    if (!userId || !guidelineJobId) {
      throw new Error("INVALID_HIS_EXPORT_PAYLOAD");
    }

    return {
      patientId: job.patientId,
      userId,
      language,
      guidelineJobId,
    };
  }

  if (job.jobType === "patient_education") {
    if (!userId) {
      throw new Error("INVALID_PATIENT_EDUCATION_PAYLOAD");
    }

    return {
      patientId: job.patientId,
      userId,
      language,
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
  enableSearch = true,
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

  const text = getResponseText(response).trim();
  if (!text) {
    throw new Error("EMPTY_GEMINI_RESPONSE");
  }

  return text;
}

function toServiceType(jobType: string): "his_export" | "patient_education" {
  if (jobType === "his_export" || jobType === "patient_education") {
    return jobType;
  }
  throw new Error(`UNSUPPORTED_PRO_REPORT_JOB_TYPE:${jobType}`);
}
