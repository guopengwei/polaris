import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  user,
} from "~/lib/database/schema";
import { updateAdminCaregiver } from "~/lib/services/admin-caregivers.server";
import {
  getHisExportResult,
  getHisExportStatus,
  getLatestCompletedGuideline,
  getPatientEducationResult,
  getPatientEducationStatus,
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

  it("loads only valid HIS export artifacts", async () => {
    const validRef = `pro-reports/his/${randomUUID()}.json`;
    const emptyRef = `pro-reports/his/${randomUUID()}.json`;
    const malformedRef = `pro-reports/his/${randomUUID()}.json`;
    const expected = {
      structured: {
        diagnosis: "Verified diagnosis",
        staging: "Verified stage",
        biomarkers: [],
        medications: [],
        treatmentPlan: "Clinician-reviewed plan",
      },
      narrative: "Clinician-reviewed narrative",
    };

    await (context?.env as Env).R2.put(validRef, JSON.stringify(expected));
    await (context?.env as Env).R2.put(emptyRef, "");
    await (context?.env as Env).R2.put(malformedRef, "{not-json");

    await expect(
      getHisExportResult(null, context?.env as Env),
    ).resolves.toBeNull();
    await expect(
      getHisExportResult("pro-reports/his/missing.json", context?.env as Env),
    ).resolves.toBeNull();
    await expect(
      getHisExportResult(emptyRef, context?.env as Env),
    ).resolves.toBeNull();
    await expect(
      getHisExportResult(malformedRef, context?.env as Env),
    ).resolves.toBeNull();
    await expect(
      getHisExportResult(validRef, context?.env as Env),
    ).resolves.toEqual(expected);
  });

  it("returns no pro-report status when no jobs exist", async () => {
    const patientId = randomUUID();

    await expect(getHisExportStatus(patientId)).resolves.toBeNull();
    await expect(getPatientEducationStatus(patientId)).resolves.toBeNull();
  });

  it("withholds legacy patient education artifacts", async () => {
    const resultRef = `pro-reports/patient-education/${randomUUID()}.md`;
    await (context?.env as Env).R2.put(
      resultRef,
      "# Legacy unreviewed patient education",
    );

    await expect(
      getPatientEducationResult(resultRef, context?.env as Env),
    ).resolves.toBeNull();
  });

  it.each([
    false,
    true,
  ])("keeps patient education closed before billing or queueing (professional=%s)", async (isProfessional) => {
    const caregiverId = await seedCaregiver(context, { isProfessional });
    const patientId = await seedPatient(context);
    const jobsBefore = await context?.db.select().from(llmJobs);
    const paymentsBefore = await context?.db.select().from(jobPaymentRecords);

    await expect(
      schedulePatientEducationJob(context?.env as Env, {
        patientId,
        userId: caregiverId,
        userRole: "caregiver_oncologist",
        language: "en",
      }),
    ).rejects.toThrow("PATIENT_EDUCATION_REQUIRES_CLINICIAN_RELEASE_GATE");

    const jobsAfter = await context?.db.select().from(llmJobs);
    const paymentsAfter = await context?.db.select().from(jobPaymentRecords);
    expect(jobsAfter).toHaveLength(jobsBefore?.length ?? 0);
    expect(paymentsAfter).toHaveLength(paymentsBefore?.length ?? 0);
    expect(context?.queues.proReports.drain()).toHaveLength(0);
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
