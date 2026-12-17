import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  documentEntities,
  documentProcessingJobs,
  documents,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import {
  addSupportConnection,
  createAdminPatient,
  getAdminPatient,
  listAdminPatients,
  updateAdminPatient,
} from "~/lib/services/admin-patients.server";
import { createTestContext } from "./utils/test-env";

describe("admin patient service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>> | null = null;

  beforeEach(async () => {
    context = await createTestContext({ maxBoundParameters: 100 });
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

  it("projects both directories above the D1 bind limit", async () => {
    if (!context) throw new Error("missing test database");
    const now = new Date();
    for (const role of ["patient", "caregiver_support"] as const) {
      for (let i = 0; i < 105; i++) {
        const id = `synthetic-${role}-${i}`;
        await context.db.insert(user).values({
          id,
          name: "Synthetic directory entry",
          email: `${id}@example.test`,
          role,
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    const { listAdminCaregivers } = await import(
      "~/lib/services/admin-caregivers.server"
    );
    expect(
      (await listAdminPatients()).filter(({ id }) =>
        id.startsWith("synthetic-patient-"),
      ),
    ).toHaveLength(105);
    expect(
      (await listAdminCaregivers()).filter(({ id }) =>
        id.startsWith("synthetic-caregiver_support-"),
      ),
    ).toHaveLength(105);
  });

  it("creates a patient with a profile", async () => {
    const email = uniqueEmail("patient");
    const patient = await createAdminPatient({
      name: "Test Patient",
      email,
      primaryDiagnosis: "Breast Cancer",
    });

    expect(patient.name).toBe("Test Patient");
    expect(patient.emailVerified).toBe(false);
    await expect(
      updateAdminPatient({ patientId: patient.id, email: uniqueEmail("new") }),
    ).rejects.toThrow("email-change-requires-verification");
    expect((await getAdminPatient(patient.id))?.email).toBe(email);
    expect(patient.profile.primaryDiagnosis).toBe("Breast Cancer");

    const summaries = await listAdminPatients();
    const found = summaries.find((entry) => entry.email === email);
    expect(found?.name).toBe("Test Patient");
  });

  it("updates patient attributes and profile fields", async () => {
    const email = uniqueEmail("patient");
    const created = await createAdminPatient({
      name: "Original Name",
      email,
      primaryDiagnosis: "Lung Cancer",
    });

    const updated = await updateAdminPatient({
      patientId: created.id,
      name: "Updated Name",
      careFacility: "City Hospital",
      diagnosisStage: "Stage II",
    });

    expect(updated.name).toBe("Updated Name");
    expect(updated.profile.careFacility).toBe("City Hospital");
    expect(updated.profile.diagnosisStage).toBe("Stage II");
  });

  it("keeps admin-created Manage connections view-only until the patient confirms", async () => {
    const email = uniqueEmail("patient");
    const patient = await createAdminPatient({
      name: "Support Target",
      email,
    });

    const adminId = `admin-${randomUUID()}`;
    await context?.db.insert(user).values({
      id: adminId,
      name: "Admin User",
      email: uniqueEmail("admin"),
      emailVerified: true,
      role: "admin",
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const caregiverEmail = uniqueEmail("caregiver");
    await addSupportConnection({
      patientId: patient.id,
      caregiverEmail,
      accessLevel: "edit",
      relationship: "Sister",
      status: "accepted",
      actorId: adminId,
    });

    const detail = await getAdminPatient(patient.id);
    expect(detail?.supportTeamConnections).toHaveLength(1);
    const [connection] = detail?.supportTeamConnections ?? [];
    expect(connection?.relationship).toBe("Sister");
    expect(connection?.accessLevel).toBe("view");
    expect(connection?.status).toBe("accepted");
  });

  it("derives admin support connection access level from the authoritative role field", async () => {
    const patient = await createAdminPatient({
      name: "Role Source Of Truth",
      email: uniqueEmail("patient-role"),
    });

    const caregiverId = randomUUID();
    await context?.db.insert(user).values({
      id: caregiverId,
      name: "Role Caregiver",
      email: uniqueEmail("caregiver-role"),
      emailVerified: true,
      role: "caregiver_support",
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await context?.db.insert(patientCaregivers).values({
      id: randomUUID(),
      patientId: patient.id,
      caregiverId,
      status: "accepted",
      role: "manage",
      manageConfirmedAt: new Date(),
      manageConfirmedBy: patient.id,
      accessLevel: "view",
      relationship: "Friend",
      invitedAt: new Date(),
      acceptedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const detail = await getAdminPatient(patient.id);
    expect(detail?.supportTeamConnections[0]?.accessLevel).toBe("edit");
  });

  it("falls back to structured diagnoses when profile is empty", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const email = uniqueEmail("patient-derived");
    const documentId = randomUUID();
    const jobId = randomUUID();

    await context?.db.insert(user).values({
      id: patientId,
      name: "Derived Patient",
      email,
      emailVerified: true,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: now,
      updatedAt: now,
    });

    await context?.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Pathology report",
      documentType: "application/pdf",
      sourceType: "upload",
      storageKey: `docs/${documentId}.pdf`,
      checksum: randomUUID().replace(/-/g, ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    await context?.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      lastError: null,
      traceId: randomUUID(),
      payload: null,
      result: null,
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });

    await context?.db.insert(documentEntities).values({
      id: randomUUID(),
      documentId,
      patientId,
      jobId,
      entityType: "diagnosis",
      value: "Stage III colorectal cancer",
      confidence: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    const summaries = await listAdminPatients();
    const found = summaries.find((entry) => entry.email === email);
    expect(found?.profile.primaryDiagnosis).toBe("Stage III colorectal cancer");
    expect(found?.profile.diagnosisStage).toBe("III");

    const detail = await getAdminPatient(patientId);
    expect(detail?.profile.primaryDiagnosis).toBe(
      "Stage III colorectal cancer",
    );
    expect(detail?.profile.diagnosisStage).toBe("III");
  });

  it("prefers oncology diagnoses over newer incidental findings in admin fallback", async () => {
    const baseTime = new Date();
    const patientId = randomUUID();
    const email = uniqueEmail("patient-oncology-priority");

    await context?.db.insert(user).values({
      id: patientId,
      name: "Priority Patient",
      email,
      emailVerified: true,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: baseTime,
      updatedAt: baseTime,
    });

    await seedDiagnosisEntity(context, {
      patientId,
      diagnosis: "Stage III colorectal cancer",
      createdAt: new Date(baseTime.getTime()),
      title: "Pathology report",
    });
    await seedDiagnosisEntity(context, {
      patientId,
      diagnosis: "Polycythemia",
      createdAt: new Date(baseTime.getTime() + 60_000),
      title: "Lab report",
    });

    const summaries = await listAdminPatients();
    const found = summaries.find((entry) => entry.email === email);
    expect(found?.profile.primaryDiagnosis).toBe("Stage III colorectal cancer");
    expect(found?.profile.diagnosisStage).toBe("III");

    const detail = await getAdminPatient(patientId);
    expect(detail?.profile.primaryDiagnosis).toBe(
      "Stage III colorectal cancer",
    );
    expect(detail?.profile.diagnosisStage).toBe("III");
  });

  it("does not derive admin fallback diagnosis from incidental findings alone", async () => {
    const baseTime = new Date();
    const patientId = randomUUID();
    const email = uniqueEmail("patient-incidental-only");

    await context?.db.insert(user).values({
      id: patientId,
      name: "Incidental Patient",
      email,
      emailVerified: true,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: baseTime,
      updatedAt: baseTime,
    });

    await seedDiagnosisEntity(context, {
      patientId,
      diagnosis: "Polycythemia",
      createdAt: new Date(baseTime.getTime()),
      title: "Lab report",
    });
    await seedDiagnosisEntity(context, {
      patientId,
      diagnosis: "Hypoalbuminemia",
      createdAt: new Date(baseTime.getTime() + 60_000),
      title: "Chemistry panel",
    });

    const summaries = await listAdminPatients();
    const found = summaries.find((entry) => entry.email === email);
    expect(found?.profile.primaryDiagnosis).toBeNull();
    expect(found?.profile.diagnosisStage).toBeNull();

    const detail = await getAdminPatient(patientId);
    expect(detail?.profile.primaryDiagnosis).toBeNull();
    expect(detail?.profile.diagnosisStage).toBeNull();
  });
});

function uniqueEmail(prefix: string) {
  return `${prefix}-${randomUUID()}@example.com`;
}

async function seedDiagnosisEntity(
  context: Awaited<ReturnType<typeof createTestContext>> | null,
  {
    patientId,
    diagnosis,
    createdAt,
    title,
  }: {
    patientId: string;
    diagnosis: string;
    createdAt: Date;
    title: string;
  },
) {
  const documentId = randomUUID();
  const jobId = randomUUID();

  await context?.db.insert(documents).values({
    id: documentId,
    patientId,
    title,
    documentType: "application/pdf",
    sourceType: "upload",
    storageKey: `docs/${documentId}.pdf`,
    checksum: randomUUID().replace(/-/g, ""),
    contentType: "application/pdf",
    sizeBytes: 1024,
    language: "en",
    status: "ready",
    priority: "standard",
    version: 1,
    uploadedBy: patientId,
    uploadedAt: createdAt,
    archivedAt: null,
    metadata: null,
    createdAt,
    updatedAt: createdAt,
  });

  await context?.db.insert(documentProcessingJobs).values({
    id: jobId,
    documentId,
    patientId,
    jobType: "ingest",
    status: "completed",
    priority: "standard",
    attempts: 1,
    maxAttempts: 5,
    lastError: null,
    traceId: randomUUID(),
    payload: null,
    result: null,
    queuedAt: createdAt,
    startedAt: createdAt,
    completedAt: createdAt,
    updatedAt: createdAt,
  });

  await context?.db.insert(documentEntities).values({
    id: randomUUID(),
    documentId,
    patientId,
    jobId,
    entityType: "diagnosis",
    value: diagnosis,
    confidence: null,
    metadata: null,
    createdAt,
    updatedAt: createdAt,
  });
}
