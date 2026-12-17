import { GoogleGenAI } from "@google/genai";
import { getQueueBinding, getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { generateGeminiContent } from "@workers/shared/gemini-request";
import { consumeLlmJobDelivery } from "@workers/shared/llm-jobs/delivery";
import { createDurableArtifactOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import { loadSnapshotByIdFromDb } from "@workers/shared/patient-snapshot";
import {
  assertLlmJobQueueMessage,
  type LlmJobQueueMessage,
} from "@workers/shared/queues";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { withStagingMaintenance } from "@workers/shared/staging-maintenance";
import { and, eq } from "drizzle-orm";
import { guidelineAnalysisRuns, guidelineJobs } from "~/lib/database/schema";
import { getResponseText } from "~/lib/gemini/response";
import { createLogger } from "~/lib/observability/logger";
import { currentEducationIdentity } from "~/lib/pro-reports/artifacts";
import { HIS_EXPORT_GENERATION_CONFIG, processHisExport } from "./his-export";
import {
  PATIENT_EDUCATION_GENERATION_CONFIG,
  processPatientEducation,
} from "./patient-education";
import { storeProfessionalAttempt } from "./store-attempt";

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen" as const;
const PRO_REPORTS_LEASE_MS = 10 * 60_000;
const PRO_REPORTS_GENERATION_MS = 8 * 60_000;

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

const handlers = {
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

      await consumeLlmJobDelivery(db, message, canonicalMessage, {
        worker: "pro-reports",
        leaseMs: PRO_REPORTS_LEASE_MS,
        requireLiveLease: true,
        owner: ownerTerminalizer,
        retryDelaySeconds: 30,
        async execute(job, guard) {
          try {
            const payload = hydrateProReportPayloadFromCanonicalJob(job);
            const attempt = {
              id: job.id,
              attempt: guard.attempt,
              traceId: guard.traceId,
            };
            if (job.jobType === "his_export") {
              return {
                status: "completed",
                resultRef: await processHisExportJob(
                  db,
                  r2,
                  env,
                  attempt,
                  payload as HisExportPayload,
                ),
              };
            }
            if (job.jobType !== "patient_education")
              throw new Error("UNSUPPORTED_PRO_REPORT_JOB_TYPE");
            if (!(await currentEducationIdentity(job)))
              throw new Error("INVALID_PATIENT_EDUCATION_PAYLOAD");
            const resultRef = await processPatientEducationJob(
              db,
              r2,
              env,
              attempt,
              payload,
            );
            return {
              status: "completed",
              resultRef,
              afterCommit: async () => {
                await enqueueReportPdfJob({
                  queue: getQueueBinding(env, "pdf"),
                  logger: createLogger("pro-reports", { jobId: job.id }),
                  reportType: "patient-education",
                  reportId: job.id,
                  patientId: payload.patientId,
                  language: payload.language,
                  traceId: guard.traceId,
                  metadata: { sourceJobId: job.id },
                });
              },
            };
          } catch (error) {
            const { code, retryable } = classifyProReportFailure(error);
            if (retryable && job.attempt < job.maxAttempts) {
              return {
                status: "retry",
                code,
                delaySeconds: Math.min(30 * 2 ** (job.attempt - 1), 600),
              };
            }
            return { status: "failed", code };
          }
        },
      });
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

export default withStagingMaintenance("pro-reports", handlers);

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

  return storeProfessionalAttempt(db, r2, {
    patientId: payload.patientId,
    reportId: job.id,
    attempt: job.attempt,
    type: "his-export",
    content: JSON.stringify(result),
  });
}

export async function processPatientEducationJob(
  db: ReturnType<typeof getWorkerDb>,
  r2: R2Bucket,
  env: ProReportsWorkerEnv,
  job: HisExportJob,
  payload: PatientEducationPayload,
  options: ProcessPatientEducationJobOptions = {},
): Promise<string> {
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

  return storeProfessionalAttempt(db, r2, {
    patientId: payload.patientId,
    reportId: job.id,
    attempt: job.attempt,
    type: "patient-education",
    content: result.markdown,
    customMetadata: {
      contractVersion: String(result.contractVersion),
      completion: "STOP",
      status: result.status,
      snapshotHash: payload.snapshotHash,
      snapshotId: payload.snapshotId,
      language: payload.language,
    },
  });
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

  const response = await generateGeminiContent(
    client.models,
    {
      model: env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        ...config,
        ...(enableSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
    },
    { timeoutMs: PRO_REPORTS_GENERATION_MS },
  );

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
