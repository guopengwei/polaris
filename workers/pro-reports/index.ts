import { GoogleGenAI } from "@google/genai";
import { getQueueBinding, getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import {
  claimLlmJob,
  completeLlmJob,
  failLlmJob,
  rescheduleLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import { createLogger } from "@workers/shared/logger";
import { finalizeJobPayment } from "@workers/shared/payment";
import {
  assertLlmJobQueueMessage,
  type LlmJobQueueMessage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, inArray } from "drizzle-orm";
import { jobPaymentRecords, llmJobs } from "~/lib/database/schema";
import { getResponseText } from "~/lib/gemini/response";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import {
  PATIENT_EDUCATION_GENERATION_CONFIG,
  processPatientEducation,
} from "./patient-education";

const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash" as const;
const PRO_REPORTS_LEASE_MS = 10 * 60_000;
const PRO_REPORTS_RETRY_BASE_SECONDS = 30;
const PRO_REPORTS_RETRY_MAX_SECONDS = 5 * 60;
const PRO_REPORTS_PAYMENT_RECONCILE_LIMIT = 100;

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
  maxAttempts: number;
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

const proReportsWorker = {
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
        leaseMs: PRO_REPORTS_LEASE_MS,
      });

      if (!claimed || !claimed.job.traceId) {
        try {
          await reconcileTerminalProReportPayment(db, canonicalMessage.jobId);
          message.ack();
        } catch {
          message.retry({
            delaySeconds: PRO_REPORTS_RETRY_BASE_SECONDS,
          });
        }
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

        if (!completed) {
          message.ack();
          continue;
        }

        try {
          await finalizeJobPayment(
            db,
            guard.jobId,
            toServiceType(claimed.job.jobType),
            true,
          );
          message.ack();
        } catch {
          message.retry({
            delaySeconds: PRO_REPORTS_RETRY_BASE_SECONDS,
          });
        }
      } catch (error) {
        const failure =
          error instanceof Error ? error : new Error(String(error));
        const attemptsRemain = guard.attempt < claimed.job.maxAttempts;

        if (attemptsRemain && isRetryableProReportError(failure)) {
          const delaySeconds = computeProReportRetryDelaySeconds(guard.attempt);
          const rescheduled = await rescheduleLlmJob(db, {
            jobId: guard.jobId,
            attempt: guard.attempt,
            traceId: guard.traceId,
            availableAt: new Date(Date.now() + delaySeconds * 1_000),
            error: failure.message,
          });

          if (rescheduled) {
            message.retry({ delaySeconds });
          } else {
            message.ack();
          }
          continue;
        }

        const failed = await failLlmJob(db, {
          jobId: guard.jobId,
          attempt: guard.attempt,
          traceId: guard.traceId,
          error: failure.message,
        });

        if (!failed) {
          message.ack();
          continue;
        }

        try {
          await finalizeJobPayment(
            db,
            guard.jobId,
            toServiceType(claimed.job.jobType),
            false,
          );
          message.ack();
        } catch {
          message.retry({
            delaySeconds: PRO_REPORTS_RETRY_BASE_SECONDS,
          });
        }
      }
    }
  },

  async scheduled(
    event: ScheduledEvent,
    env: ProReportsWorkerEnv,
  ): Promise<void> {
    const queue = getQueueBinding(env, "proReports");
    if (!queue) {
      throw new Error(
        "PRO_REPORTS_QUEUE binding is not configured for scheduled sweep",
      );
    }

    const db = getWorkerDb(env);
    await sweepStuckLlmJobs(db, queue, {
      worker: "pro-reports",
      nowMs: event.scheduledTime,
    });
    await reconcileTerminalProReportPayments(db);
  },
};

export default proReportsWorker;

export function computeProReportRetryDelaySeconds(attempt: number): number {
  const exponent = Math.min(31, Math.max(0, Math.trunc(attempt) - 1));
  return Math.min(
    PRO_REPORTS_RETRY_MAX_SECONDS,
    PRO_REPORTS_RETRY_BASE_SECONDS * 2 ** exponent,
  );
}

export function isRetryableProReportError(error: unknown): boolean {
  const status =
    error && typeof error === "object" && "status" in error
      ? (error as { status?: unknown }).status
      : undefined;
  if (typeof status === "number") {
    return status === 408 || status === 409 || status === 429 || status >= 500;
  }

  const failure = error instanceof Error ? error.message : String(error);
  const permanentMarkers = [
    "GEMINI_API_KEY is not configured",
    "HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE",
    "INVALID_HIS_EXPORT_PAYLOAD",
    "INVALID_PATIENT_EDUCATION_PAYLOAD",
    "PATIENT_CONTEXT_NOT_FOUND",
    "UNSUPPORTED_PRO_REPORT_JOB_TYPE",
  ];

  return !permanentMarkers.some((marker) => failure.includes(marker));
}

async function reconcileTerminalProReportPayment(
  db: ReturnType<typeof getWorkerDb>,
  jobId: string,
): Promise<boolean> {
  const [job] = await db
    .select({
      jobType: llmJobs.jobType,
      status: llmJobs.status,
    })
    .from(llmJobs)
    .where(and(eq(llmJobs.id, jobId), eq(llmJobs.worker, "pro-reports")))
    .limit(1);

  if (
    !job ||
    (job.status !== "completed" &&
      job.status !== "failed" &&
      job.status !== "canceled")
  ) {
    return false;
  }

  await finalizeJobPayment(
    db,
    jobId,
    toServiceType(job.jobType),
    job.status === "completed",
  );
  return true;
}

export async function reconcileTerminalProReportPayments(
  db: ReturnType<typeof getWorkerDb>,
): Promise<number> {
  const unsettled = await db
    .select({
      jobId: llmJobs.id,
      jobType: llmJobs.jobType,
      status: llmJobs.status,
    })
    .from(llmJobs)
    .innerJoin(jobPaymentRecords, eq(jobPaymentRecords.jobId, llmJobs.id))
    .where(
      and(
        eq(llmJobs.worker, "pro-reports"),
        inArray(llmJobs.jobType, ["his_export", "patient_education"]),
        inArray(llmJobs.status, ["completed", "failed", "canceled"]),
        inArray(jobPaymentRecords.paymentStatus, ["reserved", "free_trial"]),
      ),
    )
    .limit(PRO_REPORTS_PAYMENT_RECONCILE_LIMIT);

  for (const job of unsettled) {
    await finalizeJobPayment(
      db,
      job.jobId,
      toServiceType(job.jobType),
      job.status === "completed",
    );
  }

  return unsettled.length;
}

export async function processHisExportJob(
  _db: ReturnType<typeof getWorkerDb>,
  _r2: R2Bucket,
  _env: ProReportsWorkerEnv,
  _job: HisExportJob,
  _payload: HisExportPayload,
  _options: ProcessHisExportJobOptions = {},
): Promise<string> {
  // Defense in depth for already-queued messages. The application scheduler is
  // also closed, but a stale/replayed queue message must not bypass the clinical
  // release gate.
  throw new Error("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");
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

async function generateGeminiText(
  env: ProReportsWorkerEnv,
  prompt: string,
  config: Record<string, unknown>,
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
    config,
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
