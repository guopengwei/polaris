import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  user,
} from "~/lib/database/schema";
import { updateAdminCaregiver } from "~/lib/services/admin-caregivers.server";
import { finalizeJobPayment } from "~/lib/services/payment-gate.server";
import {
  getLatestCompletedGuideline,
  scheduleHisExportJob,
  schedulePatientEducationJob,
} from "~/lib/services/pro-reports.server";
import { createTestContext } from "../utils/test-env";

describe("admin caregiver pro toggle", () => {
  let context: Awaited<ReturnType<typeof createTestContext>> | null = null;

  beforeEach(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterEach(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
    context = null;
  });

  it("sets professional status with grant metadata", async () => {
    const caregiverId = randomUUID();
    const adminId = randomUUID();
    const now = new Date();

    await context?.db.insert(user).values([
      {
        id: caregiverId,
        name: "Professional Caregiver",
        email: uniqueEmail("caregiver"),
        emailVerified: true,
        role: "caregiver_oncologist",
        banned: false,
        banReason: null,
        banExpires: null,
        image: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: adminId,
        name: "Admin User",
        email: uniqueEmail("admin"),
        emailVerified: true,
        role: "admin",
        banned: false,
        banReason: null,
        banExpires: null,
        image: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await updateAdminCaregiver({
      caregiverId,
      isProfessional: true,
      adminId,
    } as never);

    const updated = await context?.db.query.user.findFirst({
      where: eq(user.id, caregiverId),
    });

    expect(updated?.isProfessional).toBe(true);
    expect(updated?.professionalGrantedBy).toBe(adminId);
    expect(updated?.professionalGrantedAt).toBeTruthy();
  });

  it("clears professional grant metadata on revoke", async () => {
    const caregiverId = randomUUID();
    const adminId = randomUUID();
    const now = new Date();

    await context?.db.insert(user).values({
      id: caregiverId,
      name: "Existing Professional",
      email: uniqueEmail("caregiver"),
      emailVerified: true,
      role: "caregiver_oncologist",
      isProfessional: true,
      professionalGrantedBy: adminId,
      professionalGrantedAt: now,
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: now,
      updatedAt: now,
    });

    await updateAdminCaregiver({
      caregiverId,
      isProfessional: false,
      adminId,
    } as never);

    const updated = await context?.db.query.user.findFirst({
      where: eq(user.id, caregiverId),
    });

    expect(updated?.isProfessional).toBe(false);
    expect(updated?.professionalGrantedBy).toBeNull();
    expect(updated?.professionalGrantedAt).toBeNull();
  });
});

describe("pro report scheduling", () => {
  let context: Awaited<ReturnType<typeof createTestContext>> | null = null;

  beforeEach(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterEach(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
    context = null;
  });

  it("keeps HIS export closed before any authorization or billing work", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: false,
    });

    await expect(
      scheduleHisExportJob(context?.env as Env, {
        patientId: "patient-1",
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
        guidelineJobId: "guideline-1",
      }),
    ).rejects.toThrow("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");
  });

  it("does not reveal guideline existence while HIS export is closed", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });

    await expect(
      scheduleHisExportJob(context?.env as Env, {
        patientId: "patient-1",
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
        guidelineJobId: "missing-guideline",
      }),
    ).rejects.toThrow("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");
  });

  it("does not schedule HIS export for professional caregivers", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });
    const patientId = await seedPatient(context);
    const guidelineJobId = await seedGuidelineJob(context, patientId);

    await expect(
      scheduleHisExportJob(context?.env as Env, {
        patientId,
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
        guidelineJobId,
      }),
    ).rejects.toThrow("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");

    expect(context?.queues.proReports.drain()).toHaveLength(0);
  });

  it("finds completed caregiver guidelines for managed-patient pro reports", async () => {
    const patientId = await seedPatient(context);
    const guidelineJobId = await seedGuidelineJob(context, patientId, {
      audience: "caregiver",
    });

    const guideline = await getLatestCompletedGuideline(patientId, "caregiver");

    expect(guideline?.id).toBe(guidelineJobId);
  });

  it("keeps caregiver-audience HIS export behind the same release gate", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });
    const patientId = await seedPatient(context);
    const guidelineJobId = await seedGuidelineJob(context, patientId, {
      audience: "caregiver",
    });

    await expect(
      scheduleHisExportJob(context?.env as Env, {
        patientId,
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
        guidelineJobId,
        audience: "caregiver",
      }),
    ).rejects.toThrow("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");
  });

  it("rejects patient education for non-professional caregivers", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: false,
    });

    await expect(
      schedulePatientEducationJob(context?.env as Env, {
        patientId: "patient-1",
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
      }),
    ).rejects.toThrow("PROFESSIONAL_REQUIRED");
  });

  it("schedules patient education for professional caregivers", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });
    const patientId = await seedPatient(context);

    const jobId = await schedulePatientEducationJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
    });

    expect(jobId).toBeTruthy();

    const canonicalJob = await context?.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, jobId),
    });
    expect(canonicalJob?.worker).toBe("pro-reports");
    expect(canonicalJob?.jobType).toBe("patient_education");
  });

  it("keeps payment reserved and recovers an ambiguous enqueue failure", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });
    const patientId = await seedPatient(context);
    const failingQueue = {
      send: async () => {
        throw new Error("queue unavailable");
      },
      sendBatch: async () => {
        throw new Error("queue unavailable");
      },
    } as unknown as Queue;
    const failingEnv = {
      ...(context?.env as Env),
      PRO_REPORTS_QUEUE: failingQueue,
    } as Env;

    await expect(
      schedulePatientEducationJob(failingEnv, {
        patientId,
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
      }),
    ).rejects.toThrow("queue unavailable");

    const persistedJobs = await context?.db
      .select()
      .from(llmJobs)
      .where(
        and(
          eq(llmJobs.patientId, patientId),
          eq(llmJobs.worker, "pro-reports"),
        ),
      )
      .limit(1);
    const persistedJob = persistedJobs?.[0];
    const persistedPayments = await context?.db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.jobId, persistedJob?.id ?? ""))
      .limit(1);
    const persistedPayment = persistedPayments?.[0];

    expect(persistedJob?.status).toBe("queued");
    expect(persistedJob?.lastError).toBe("PRO_REPORT_QUEUE_ENQUEUE_FAILED");
    expect(persistedJob?.completedAt).toBeNull();
    expect(["reserved", "free_trial"]).toContain(
      persistedPayment?.paymentStatus,
    );

    const recoveredJobId = await schedulePatientEducationJob(
      context?.env as Env,
      {
        patientId,
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
      },
    );
    const recoveredJob = await context?.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, recoveredJobId),
    });
    const paymentRecords = await context?.db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.jobId, recoveredJobId));

    expect(recoveredJobId).toBe(persistedJob?.id);
    expect(recoveredJob?.lastError).toBeNull();
    expect(paymentRecords).toHaveLength(1);
    expect(context?.queues.proReports.drain()).toHaveLength(1);
  });

  it("creates a fresh auditable payment attempt after a failed job", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });
    const patientId = await seedPatient(context);

    const firstJobId = await schedulePatientEducationJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
    });
    context?.queues.proReports.drain();

    const failedAt = new Date();
    await context?.db
      .update(llmJobs)
      .set({
        status: "failed",
        lastError: "terminal generation failure",
        completedAt: failedAt,
        updatedAt: failedAt,
      })
      .where(eq(llmJobs.id, firstJobId));
    await finalizeJobPayment(firstJobId, "patient_education", false);

    const secondJobId = await schedulePatientEducationJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
    });

    const [firstJob, secondJob] = await Promise.all([
      context?.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, firstJobId),
      }),
      context?.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, secondJobId),
      }),
    ]);
    const [firstPayment, secondPayment] = await Promise.all([
      context?.db.query.jobPaymentRecords.findFirst({
        where: and(
          eq(jobPaymentRecords.jobId, firstJobId),
          eq(jobPaymentRecords.serviceType, "patient_education"),
        ),
      }),
      context?.db.query.jobPaymentRecords.findFirst({
        where: and(
          eq(jobPaymentRecords.jobId, secondJobId),
          eq(jobPaymentRecords.serviceType, "patient_education"),
        ),
      }),
    ]);

    expect(secondJobId).not.toBe(firstJobId);
    expect(firstJob?.idempotencyKey).toContain(":failed:");
    expect(firstPayment?.paymentStatus).toBe("refunded");
    expect(secondJob?.status).toBe("queued");
    expect(["reserved", "free_trial"]).toContain(secondPayment?.paymentStatus);
  });
});

function uniqueEmail(prefix: string) {
  return `${prefix}-${randomUUID()}@example.com`;
}

async function seedCaregiver(
  context: Awaited<ReturnType<typeof createTestContext>> | null,
  input: { isProfessional: boolean },
) {
  const caregiverId = randomUUID();
  const now = new Date();

  await context?.db.insert(user).values({
    id: caregiverId,
    name: "Caregiver",
    email: uniqueEmail("caregiver"),
    emailVerified: true,
    role: "caregiver_oncologist",
    isProfessional: input.isProfessional,
    banned: false,
    banReason: null,
    banExpires: null,
    image: null,
    createdAt: now,
    updatedAt: now,
  });

  return caregiverId;
}

async function seedPatient(
  context: Awaited<ReturnType<typeof createTestContext>> | null,
) {
  const patientId = randomUUID();
  const now = new Date();

  await context?.db.insert(user).values({
    id: patientId,
    name: "Patient",
    email: uniqueEmail("patient"),
    emailVerified: true,
    role: "patient",
    banned: false,
    banReason: null,
    banExpires: null,
    image: null,
    createdAt: now,
    updatedAt: now,
  });

  return patientId;
}

async function seedGuidelineJob(
  context: Awaited<ReturnType<typeof createTestContext>> | null,
  patientId: string,
  options: { audience?: "patient" | "caregiver" } = {},
) {
  const guidelineJobId = randomUUID();
  const now = new Date();

  await context?.db.insert(guidelineJobs).values({
    id: guidelineJobId,
    type: "analysis",
    patientId,
    guidelineId: "nccn-nsclc",
    audience: options.audience ?? "patient",
    contextHash: "ctx-guideline",
    questionHash: null,
    language: "en",
    status: "completed",
    attempts: 1,
    maxAttempts: 5,
    lastError: null,
    resultId: null,
    payload: null,
    result: null,
    pdfKey: null,
    queuedAt: now,
    startedAt: now,
    completedAt: now,
    nextAttemptAt: null,
    createdAt: now,
    updatedAt: now,
  });

  return guidelineJobId;
}
