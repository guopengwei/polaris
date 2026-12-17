import { randomUUID } from "node:crypto";
import {
  finalizeJobPayment,
  reconcileTransitionalJobPayments,
} from "@workers/shared/payment";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  patientContextSnapshots,
  patientSnapshotHeads,
  user,
} from "~/lib/database/schema";
import { updateAdminCaregiver } from "~/lib/services/admin-caregivers.server";
import {
  getHisExportResult,
  getLatestCompletedGuideline,
  getPatientEducationStatus,
  scheduleHisExportJob,
  schedulePatientEducationJob,
} from "~/lib/services/pro-reports.server";
import { educationFixture } from "../utils/education-fixtures";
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

  it("rejects stored HIS exports that lack the clinician-review warning", async () => {
    const resultRef = `pro-reports/his-export/${randomUUID()}.json`;
    await context?.env.R2.put(
      resultRef,
      JSON.stringify({
        structured: {
          diagnosis: "Legacy diagnosis",
          staging: "Not verified",
          biomarkers: [],
          medications: [],
          treatmentPlan: "Not verified",
        },
        narrative: "Legacy draft without a warning.",
      }),
    );

    await expect(
      getHisExportResult(resultRef, context?.env as Env),
    ).resolves.toBeNull();
  });

  it("rejects HIS export for non-professional caregivers", async () => {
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
    ).rejects.toThrow("PROFESSIONAL_REQUIRED");
  });

  it("rejects HIS export when the guideline job is missing", async () => {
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
    ).rejects.toThrow("GUIDELINE_NOT_FOUND");
  });

  it("schedules HIS export for professional caregivers", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });
    const patientId = await seedPatient(context);
    const guidelineJobId = await seedGuidelineJob(context, patientId);

    const jobId = await scheduleHisExportJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
      guidelineJobId,
    });

    const canonicalJob = await context?.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, jobId),
    });
    expect(canonicalJob).toMatchObject({
      worker: "pro-reports",
      jobType: "his_export",
      patientId,
      requestedBy: caregiverId,
      status: "queued",
    });
    expect(context?.queues.proReports.drain()).toHaveLength(1);
  });

  it("finds completed caregiver guidelines for managed-patient pro reports", async () => {
    const patientId = await seedPatient(context);
    const guidelineJobId = await seedGuidelineJob(context, patientId, {
      audience: "caregiver",
    });

    const guideline = await getLatestCompletedGuideline(patientId, "caregiver");

    expect(guideline?.id).toBe(guidelineJobId);
  });

  it("schedules HIS export from a caregiver-audience guideline", async () => {
    const caregiverId = await seedCaregiver(context, {
      isProfessional: true,
    });
    const patientId = await seedPatient(context);
    const guidelineJobId = await seedGuidelineJob(context, patientId, {
      audience: "caregiver",
    });

    const jobId = await scheduleHisExportJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
      guidelineJobId,
      audience: "caregiver",
    });

    expect(jobId).toBeTruthy();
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

  it("pins patient education to the current head when an older snapshot is reused", async () => {
    const caregiverId = await seedCaregiver(context, { isProfessional: true });
    const patientId = await seedPatient(context);
    const original = await context?.db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.patientId, patientId),
    });
    await context?.db.insert(patientContextSnapshots).values({
      ...original!,
      id: randomUUID(),
      inputHash: "newer-obsolete",
      generatedAt: new Date(Date.now() + 60000),
    });
    await context?.db
      .insert(patientSnapshotHeads)
      .values({ patientId, snapshotId: original?.id, revision: 3 });
    const id = await schedulePatientEducationJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
    });
    const job = await context?.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, id),
    });
    expect(JSON.parse(job?.payload ?? "{}")).toMatchObject({
      snapshotId: original?.id,
      snapshotHash: original?.inputHash,
    });
  });

  it("retains the published artifact and its provenance during a replacement", async () => {
    const caregiverId = await seedCaregiver(context, { isProfessional: true });
    const patientId = await seedPatient(context);
    const id = await schedulePatientEducationJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
    });
    if (!context) throw new Error("Missing fixture");
    const original = await context.db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.patientId, patientId),
    });
    const education = await educationFixture(context.env.R2, patientId, id, {
      snapshotId: original?.id,
      snapshotHash: original?.inputHash,
    });
    await context.db
      .update(llmJobs)
      .set({
        status: "completed",
        ...education,
        completedAt: new Date(),
      })
      .where(eq(llmJobs.id, id));
    const nextId = randomUUID();
    await context?.db
      .insert(patientContextSnapshots)
      .values({ ...original!, id: nextId, inputHash: "replacement-snapshot" });
    await context?.db
      .insert(patientSnapshotHeads)
      .values({ patientId, snapshotId: nextId, revision: 2 });
    const replacement = await schedulePatientEducationJob(context?.env as Env, {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
    });
    // A later metadata update to the previous artifact cannot hide active work.
    await context?.db
      .update(llmJobs)
      .set({ updatedAt: new Date(Date.now() + 60_000) })
      .where(eq(llmJobs.id, id));
    const status = await getPatientEducationStatus(patientId);
    expect(status).toMatchObject({
      id: replacement,
      status: "queued",
      resultRef: education.resultRef,
      artifact: { id, stale: true, snapshotId: original?.id },
    });
  });

  it("keeps admitted work payable across a dispatch write failure", async () => {
    if (!context) throw new Error("context missing");
    const caregiverId = await seedCaregiver(context, { isProfessional: true });
    const patientId = await seedPatient(context);
    const input = {
      patientId,
      userId: caregiverId,
      userRole: "caregiver_oncologist",
      language: "en",
    };
    await context.env.DB.exec(
      `create trigger dispatch_failure before update of dispatch_attempts on llm_jobs begin select raise(abort,'dispatch failure'); end;`,
    );
    let jobId: string;
    try {
      jobId = await schedulePatientEducationJob(context.env, input);
    } finally {
      await context.env.DB.exec("drop trigger dispatch_failure");
    }
    expect(await schedulePatientEducationJob(context.env, input)).toBe(jobId);
    await reconcileTransitionalJobPayments(
      context.db,
      new Date(Date.now() + 600_000),
    );
    const state = () =>
      context?.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.jobId, jobId),
      });
    expect((await state())?.paymentStatus).toBe("free_trial");
    await finalizeJobPayment(context.db, jobId, "patient_education", true);
    expect((await state())?.paymentStatus).toBe("charged");
    await expect(
      finalizeJobPayment(context.db, jobId, "patient_education", false),
    ).rejects.toThrow("professional_payment_settlement_conflict");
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
  await context?.db.insert(patientContextSnapshots).values({
    id: randomUUID(),
    patientId,
    snapshotLevel: "full",
    schemaVersion: 1,
    inputHash: `snapshot-${patientId}`,
    documentIds: "[]",
    documentCount: 0,
    summary: "{}",
    generatedAt: now,
    lastAccessedAt: now,
    createdAt: now,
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
