import { getQueueBinding, getR2Binding } from "@workers/shared/bindings";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { and, desc, eq } from "drizzle-orm";
import { PATIENT_EDUCATION_CREDITS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  guidelineJobs,
  llmJobs,
  user as userTable,
} from "~/lib/database/schema";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "./payment-gate.server";

type EnvWithProReportsQueue = Env & {
  PRO_REPORTS_QUEUE?: Queue;
};

type ProReportJobType = "his_export" | "patient_education";
type GuidelineAudience = "patient" | "caregiver";

export type ProReportStatus = Pick<
  typeof llmJobs.$inferSelect,
  | "id"
  | "jobType"
  | "status"
  | "resultRef"
  | "pdfKey"
  | "lastError"
  | "queuedAt"
  | "claimedAt"
  | "completedAt"
  | "createdAt"
  | "updatedAt"
>;

export type HisExportResult = {
  structured: {
    diagnosis: string;
    staging: string;
    biomarkers: Array<{
      name: string;
      value: string;
      unit: string;
    }>;
    medications: string[];
    treatmentPlan: string;
  };
  narrative: string;
};

type HisExportInput = {
  patientId: string;
  userId: string;
  userRole: string;
  language: string;
  guidelineJobId: string;
  audience?: GuidelineAudience;
};

type PatientEducationInput = {
  patientId: string;
  userId: string;
  userRole: string;
  language: string;
};

type ScheduleProReportInput = {
  env: EnvWithProReportsQueue;
  patientId: string;
  userId: string;
  userRole: string;
  language: string;
  jobType: ProReportJobType;
  creditsRequired: number;
  idempotencyKey: string;
  payload: Record<string, unknown>;
};

export async function getLatestCompletedGuideline(
  patientId: string,
  audience: GuidelineAudience = "patient",
) {
  const [guidelineJob] = await db
    .select({
      id: guidelineJobs.id,
      guidelineId: guidelineJobs.guidelineId,
      language: guidelineJobs.language,
      completedAt: guidelineJobs.completedAt,
      createdAt: guidelineJobs.createdAt,
      updatedAt: guidelineJobs.updatedAt,
    })
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.audience, audience),
        eq(guidelineJobs.status, "completed"),
      ),
    )
    .orderBy(
      desc(guidelineJobs.completedAt),
      desc(guidelineJobs.updatedAt),
      desc(guidelineJobs.createdAt),
    )
    .limit(1);

  return guidelineJob ?? null;
}

export async function getHisExportStatus(patientId: string) {
  return getLatestProReportStatus(patientId, "his_export");
}

export async function getPatientEducationStatus(patientId: string) {
  return getLatestProReportStatus(patientId, "patient_education");
}

export async function getHisExportResult(
  resultRef: string | null | undefined,
  env?: Env,
): Promise<HisExportResult | null> {
  if (!resultRef) {
    return null;
  }

  const object = await getR2Binding(env).get(resultRef);
  if (!object) {
    return null;
  }

  const raw = await object.text();
  if (!raw.trim()) {
    return null;
  }

  try {
    return JSON.parse(raw) as HisExportResult;
  } catch {
    return null;
  }
}

export async function getPatientEducationResult(
  resultRef: string | null | undefined,
  env?: Env,
): Promise<string | null> {
  if (!resultRef) {
    return null;
  }

  const object = await getR2Binding(env).get(resultRef);
  if (!object) {
    return null;
  }

  const raw = await object.text();
  return raw.trim() ? raw : null;
}

export async function scheduleHisExportJob(
  _env: EnvWithProReportsQueue,
  _input: HisExportInput,
): Promise<string> {
  // A generative diagnosis/staging/medication plan must not be presented as
  // EMR-ready clinical documentation without source-level verification and a
  // licensed-clinician release workflow. Keep the endpoint closed until that
  // governed workflow exists; importantly, this happens before credits are
  // reserved or a job is created.
  throw new Error("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");
}

export async function schedulePatientEducationJob(
  env: EnvWithProReportsQueue,
  input: PatientEducationInput,
): Promise<string> {
  await requireProfessional(input.userId);

  return scheduleProReportJob({
    env,
    patientId: input.patientId,
    userId: input.userId,
    userRole: input.userRole,
    language: input.language,
    jobType: "patient_education",
    creditsRequired: PATIENT_EDUCATION_CREDITS,
    idempotencyKey: `patient_education:${input.patientId}`,
    payload: {
      patientId: input.patientId,
      userId: input.userId,
      language: input.language,
    },
  });
}

async function requireProfessional(userId: string): Promise<void> {
  const [caregiver] = await db
    .select({
      isProfessional: userTable.isProfessional,
    })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1);

  if (!caregiver?.isProfessional) {
    throw new Error("PROFESSIONAL_REQUIRED");
  }
}

async function getLatestProReportStatus(
  patientId: string,
  jobType: ProReportJobType,
): Promise<ProReportStatus | null> {
  const [job] = await db
    .select({
      id: llmJobs.id,
      jobType: llmJobs.jobType,
      status: llmJobs.status,
      resultRef: llmJobs.resultRef,
      pdfKey: llmJobs.pdfKey,
      lastError: llmJobs.lastError,
      queuedAt: llmJobs.queuedAt,
      claimedAt: llmJobs.claimedAt,
      completedAt: llmJobs.completedAt,
      createdAt: llmJobs.createdAt,
      updatedAt: llmJobs.updatedAt,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.patientId, patientId),
        eq(llmJobs.worker, "pro-reports"),
        eq(llmJobs.jobType, jobType),
      ),
    )
    .orderBy(desc(llmJobs.updatedAt), desc(llmJobs.createdAt))
    .limit(1);

  return job ?? null;
}

async function findExistingProReportJob(idempotencyKey: string) {
  const [job] = await db
    .select({
      id: llmJobs.id,
      status: llmJobs.status,
      jobType: llmJobs.jobType,
      phase: llmJobs.phase,
      attempt: llmJobs.attempt,
      traceId: llmJobs.traceId,
      lastError: llmJobs.lastError,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, "pro-reports"),
        eq(llmJobs.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1);

  return job ?? null;
}

async function scheduleProReportJob(
  input: ScheduleProReportInput,
): Promise<string> {
  const queue = getQueueBinding(input.env, "proReports");
  if (!queue) {
    throw new Error("PRO_REPORTS_QUEUE binding is not configured");
  }

  const existingJob = await findExistingProReportJob(input.idempotencyKey);
  if (existingJob && existingJob.status !== "failed") {
    if (
      existingJob.status === "queued" &&
      existingJob.lastError === "PRO_REPORT_QUEUE_ENQUEUE_FAILED" &&
      existingJob.traceId
    ) {
      await queue.send(
        createLlmJobQueueMessage({
          jobId: existingJob.id,
          worker: "pro-reports",
          jobType: existingJob.jobType,
          phase: existingJob.phase,
          attempt: existingJob.attempt,
          traceId: existingJob.traceId,
        }),
      );

      await db
        .update(llmJobs)
        .set({
          lastError: null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(llmJobs.id, existingJob.id),
            eq(llmJobs.worker, "pro-reports"),
            eq(llmJobs.status, "queued"),
            eq(llmJobs.traceId, existingJob.traceId),
          ),
        )
        .run();
    }

    return existingJob.id;
  }

  if (existingJob) {
    const archived = await db
      .update(llmJobs)
      .set({
        idempotencyKey: `${input.idempotencyKey}:failed:${existingJob.id}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(llmJobs.id, existingJob.id),
          eq(llmJobs.worker, "pro-reports"),
          eq(llmJobs.status, "failed"),
          eq(llmJobs.idempotencyKey, input.idempotencyKey),
        ),
      )
      .returning({ id: llmJobs.id });

    if (archived.length === 0) {
      throw new Error("PRO_REPORT_RETRY_CONFLICT");
    }
  }

  const now = new Date();
  const jobId = crypto.randomUUID();
  const traceId = crypto.randomUUID();
  let paymentRecordId: string | null = null;
  let jobPersisted = false;

  try {
    const paymentResult = await processJobPayment(
      input.userId,
      input.userRole,
      jobId,
      input.jobType,
      input.creditsRequired,
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    paymentRecordId = paymentResult.paymentRecordId;

    await createLlmJob(db, {
      id: jobId,
      worker: "pro-reports",
      jobType: input.jobType,
      patientId: input.patientId,
      requestedBy: input.userId,
      phase: "default",
      priority: "interactive",
      maxAttempts: 5,
      traceId,
      idempotencyKey: input.idempotencyKey,
      payload: input.payload,
      availableAt: now,
      queuedAt: now,
    });
    jobPersisted = true;

    const message = createLlmJobQueueMessage({
      jobId,
      worker: "pro-reports",
      jobType: input.jobType,
      phase: "default",
      attempt: 0,
      traceId,
    });

    await queue.send(message);

    return jobId;
  } catch (error) {
    if (jobPersisted) {
      await db
        .update(llmJobs)
        .set({
          lastError: "PRO_REPORT_QUEUE_ENQUEUE_FAILED",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(llmJobs.id, jobId),
            eq(llmJobs.worker, "pro-reports"),
            eq(llmJobs.status, "queued"),
            eq(llmJobs.traceId, traceId),
          ),
        )
        .run();
    } else if (paymentRecordId) {
      await refundPaymentRecord(paymentRecordId, `${input.jobType}_error`);
    }
    throw error;
  }
}

export { PaymentRequiredError };
