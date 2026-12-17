import { getQueueBinding, getR2Binding } from "@workers/shared/bindings";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  HIS_EXPORT_CREDITS,
  PATIENT_EDUCATION_CREDITS,
} from "~/lib/constants/credits";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  llmJobs,
  user as userTable,
} from "~/lib/database/schema";
import {
  currentEducationIdentity,
  EDUCATION_CONTRACT_VERSION,
  educationJobVersions,
  educationRequestKey,
  readEducationSource,
} from "~/lib/pro-reports/artifacts";
import {
  type HisExportResult,
  hisExportResultSchema,
} from "~/lib/pro-reports/his-export";
import { getLatestPatientSnapshot } from "./patient-snapshot-read.server";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "./payment-gate.server";
import {
  getProfessionalReportArtifact,
  type ProfessionalReportArtifact,
} from "./pro-report-provenance.server";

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
> & { artifact: ProfessionalReportArtifact | null };

export type { HisExportResult };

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
  requestKey: string;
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
    const parsed = hisExportResultSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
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

  // Only canonical winners are displayable. Never treat an attempt key alone
  // (or an older, mutable job key) as authorization to read its bytes.
  const id = resultRef.split("/").at(-2);
  if (!id) return null;
  const job = await db.query.llmJobs.findFirst({
    where: and(
      eq(llmJobs.id, id),
      eq(llmJobs.worker, "pro-reports"),
      eq(llmJobs.jobType, "patient_education"),
      eq(llmJobs.status, "completed"),
      eq(llmJobs.resultRef, resultRef),
    ),
  });
  return job ? readEducationSource(getR2Binding(env), job) : null;
}

export async function scheduleHisExportJob(
  env: EnvWithProReportsQueue,
  input: HisExportInput,
): Promise<string> {
  await requireProfessional(input.userId);
  const audience = input.audience ?? "patient";

  const guidelineJob = await db.query.guidelineJobs.findFirst({
    where: and(
      eq(guidelineJobs.id, input.guidelineJobId),
      eq(guidelineJobs.patientId, input.patientId),
      eq(guidelineJobs.type, "analysis"),
      eq(guidelineJobs.audience, audience),
      eq(guidelineJobs.status, "completed"),
    ),
  });

  if (!guidelineJob) {
    throw new Error("GUIDELINE_NOT_FOUND");
  }

  const analysis = guidelineJob.resultId
    ? await db.query.guidelineAnalysisRuns.findFirst({
        columns: { id: true, snapshotId: true, contextHash: true },
        where: and(
          eq(guidelineAnalysisRuns.id, guidelineJob.resultId),
          eq(guidelineAnalysisRuns.patientId, input.patientId),
        ),
      })
    : null;
  const fallbackSnapshot = analysis
    ? null
    : await getLatestPinnedSnapshot(input.patientId);
  const snapshotId = analysis?.snapshotId ?? fallbackSnapshot?.id;
  const snapshotHash = analysis?.contextHash ?? fallbackSnapshot?.inputHash;
  if (!snapshotId || !snapshotHash) {
    throw new Error("PATIENT_CONTEXT_NOT_FOUND");
  }
  const requestKey = await sha256Hex(
    JSON.stringify({
      type: "his_export",
      patientId: input.patientId,
      guidelineJobId: guidelineJob.id,
      guidelineResultId: analysis?.id ?? guidelineJob.id,
      snapshotId,
      snapshotHash,
      audience,
      language: input.language,
      promptVersion: 1,
      schemaVersion: 1,
    }),
  );

  return scheduleProReportJob({
    env,
    patientId: input.patientId,
    userId: input.userId,
    userRole: input.userRole,
    language: input.language,
    jobType: "his_export",
    creditsRequired: HIS_EXPORT_CREDITS,
    requestKey,
    payload: {
      patientId: input.patientId,
      userId: input.userId,
      language: input.language,
      guidelineJobId: input.guidelineJobId,
      audience,
      snapshotId,
      snapshotHash,
    },
  });
}

export async function schedulePatientEducationJob(
  env: EnvWithProReportsQueue,
  input: PatientEducationInput,
): Promise<string> {
  await requireProfessional(input.userId);

  const snapshot = await getLatestPinnedSnapshot(input.patientId);
  if (!snapshot) throw new Error("PATIENT_CONTEXT_NOT_FOUND");
  const source = {
    patientId: input.patientId,
    language: input.language,
    snapshotId: snapshot.id,
    snapshotHash: snapshot.inputHash,
  };
  const requestKey = await educationRequestKey(source);

  return scheduleProReportJob({
    env,
    patientId: input.patientId,
    userId: input.userId,
    userRole: input.userRole,
    language: input.language,
    jobType: "patient_education",
    creditsRequired: PATIENT_EDUCATION_CREDITS,
    requestKey,
    payload: {
      ...source,
      userId: input.userId,
      contractVersion: EDUCATION_CONTRACT_VERSION,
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

async function getLatestPinnedSnapshot(patientId: string) {
  return getLatestPatientSnapshot(db, patientId);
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
    .orderBy(
      sql`CASE WHEN ${llmJobs.status} IN ('queued', 'processing', 'retrying') THEN 0 ELSE 1 END`,
      sql`${llmJobs}.rowid DESC`,
    )
    .limit(1);

  if (!job) return null;
  const published = await getProfessionalReportArtifact(patientId, jobType);
  return {
    ...job,
    pdfKey:
      jobType === "patient_education"
        ? (published?.artifact.pdfKey ?? null)
        : job.pdfKey,
    resultRef: published?.resultRef ?? null,
    artifact: published?.artifact ?? null,
  };
}

async function findReusableProReportJob(requestKey: string, env?: Env) {
  const [job] = await db
    .select()
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, "pro-reports"),
        eq(llmJobs.requestKey, requestKey),
        inArray(llmJobs.status, ["queued", "processing", "completed"]),
      ),
    )
    .orderBy(
      sql`CASE WHEN ${llmJobs.status} = 'completed' THEN 1 ELSE 0 END`,
      sql`${llmJobs}.rowid DESC`,
    )
    .limit(1);

  if (job?.jobType === "patient_education") {
    if (job.status === "completed") {
      // A missing or incompatible artifact permits a fresh, explicitly
      // requested job. Storage exceptions must abort before reserving payment.
      if (!(await readEducationSource(getR2Binding(env), job))) return null;
    } else if (!(await currentEducationIdentity(job))) {
      throw new Error("PATIENT_EDUCATION_UNAVAILABLE");
    }
  }
  return job ?? null;
}

async function findReplacedProReportJob(requestKey: string) {
  return db.query.llmJobs.findFirst({
    columns: { id: true },
    where: and(
      eq(llmJobs.worker, "pro-reports"),
      eq(llmJobs.requestKey, requestKey),
      eq(llmJobs.status, "failed"),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });
}

async function scheduleProReportJob(
  input: ScheduleProReportInput,
): Promise<string> {
  const queue = getQueueBinding(input.env, "proReports");
  if (!queue) {
    throw new Error("PRO_REPORTS_QUEUE binding is not configured");
  }

  const existingJob = await findReusableProReportJob(
    input.requestKey,
    input.env,
  );
  if (existingJob) {
    return existingJob.id;
  }

  const now = new Date();
  const replacedJob = await findReplacedProReportJob(input.requestKey);
  const jobId = crypto.randomUUID();
  const traceId = crypto.randomUUID();
  const idempotencyKey = `pro-report-attempt:${jobId}`;
  let paymentRecordId: string | null = null;

  try {
    const paymentResult = await processJobPayment(
      input.userId,
      input.userRole,
      jobId,
      input.jobType,
      input.creditsRequired,
      "professional",
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    paymentRecordId = paymentResult.paymentRecordId;

    await createNewLlmJob(db, {
      id: jobId,
      worker: "pro-reports",
      jobType: input.jobType,
      patientId: input.patientId,
      requestedBy: input.userId,
      priority: "interactive",
      traceId,
      requestKey: input.requestKey,
      idempotencyKey,
      ...(input.jobType === "patient_education" ? educationJobVersions : {}),
      payload: {
        ...input.payload,
        replacesJobId: replacedJob?.id ?? null,
        requestKey: input.requestKey,
      },
      availableAt: now,
      queuedAt: now,
    });
  } catch (error) {
    if (!paymentRecordId) throw error;
    // A committed INSERT is the admission point. If readback itself fails,
    // leave the reservation for the guarded orphan sweep, never guess.
    const admitted = await db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, jobId),
    });
    if (admitted) {
      if (
        admitted.worker !== "pro-reports" ||
        admitted.jobType !== input.jobType ||
        admitted.patientId !== input.patientId ||
        admitted.requestedBy !== input.userId ||
        admitted.requestKey !== input.requestKey ||
        admitted.idempotencyKey !== idempotencyKey
      )
        throw new Error("pro_report_admission_conflict");
      return jobId;
    }
    await refundPaymentRecord(paymentRecordId, `${input.jobType}_not_admitted`);
    const winner = await findReusableProReportJob(input.requestKey, input.env);
    if (winner) return winner.id;
    throw error;
  }
  // The scheduler owns delivery after durable acceptance, even on a D1
  // dispatch read failure or a queue acknowledgement timeout.
  await dispatchLlmJob(db, queue, { jobId, worker: "pro-reports" }).catch(
    () => undefined,
  );
  return jobId;
}

export { PaymentRequiredError };
