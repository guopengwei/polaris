import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  molecularTumorBoardReports,
  patientCaregivers,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import {
  getTumorBoardSources,
  startMolecularTumorBoardTask,
} from "~/lib/services/molecular-tumor-board.server";
import {
  createProxyPatient,
  deleteProxyPatient,
  MAX_PROXY_PATIENTS_PER_CAREGIVER,
  resolveProxyContext,
} from "~/lib/services/proxy-patient.server";
import { createTestContext } from "./utils/test-env";

describe("proxy patients integration", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const { db } = context;

    await db.delete(jobPaymentRecords).run();
    await db.delete(molecularTumorBoardReports).run();
    await db.delete(aiTasks).run();
    await db.delete(documentInsights).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
    await db.delete(patientProfiles).run();
    await db.delete(patientCaregivers).run();
    await db.delete(user).run();
    context.queues.molecularTumorBoard.drain();
  });

  async function seedCaregiver() {
    const caregiverId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: caregiverId,
      email: `${caregiverId}@example.com`,
      name: "Proxy Caregiver",
      emailVerified: true,
      image: null,
      role: CAREGIVER_ROLE_VALUES[2],
      preferredLanguage: "en",
      isProxy: false,
      isProfessional: true,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    return caregiverId;
  }

  async function seedTumorBoardSourceDocuments(
    patientId: string,
    reviewerId: string,
  ) {
    const now = new Date();

    const pathologyDocumentId = randomUUID();
    await context.db.insert(documents).values({
      id: pathologyDocumentId,
      patientId,
      title: "Pathology Report",
      documentType: "Pathology",
      status: "ready",
      storageKey: `docs/${pathologyDocumentId}.pdf`,
      checksum: randomUUID(),
      contentType: "application/pdf",
      sizeBytes: 2048,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const pathologyJobId = randomUUID();
    await context.db.insert(documentProcessingJobs).values({
      id: pathologyJobId,
      documentId: pathologyDocumentId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });

    await context.db.insert(documentInsights).values({
      jobId: pathologyJobId,
      documentId: pathologyDocumentId,
      patientId,
      extractedText:
        "Diagnosis: Lung adenocarcinoma\nSpecimen ID: LUNG-20260809 tissue biopsy from the lung upper lobe.\nPathology findings for integration test.",
      insightMetadata: JSON.stringify({
        clinicalVerification: {
          status: "clinician_verified",
          scope: "source_fact_by_fact",
          version: 1,
        },
      }),
      reviewedAt: now,
      reviewedBy: reviewerId,
      createdAt: now,
      updatedAt: now,
    });

    const genomicsDocumentId = randomUUID();
    await context.db.insert(documents).values({
      id: genomicsDocumentId,
      patientId,
      title: "Genomics Report",
      documentType: "Genomics",
      status: "ready",
      storageKey: `docs/${genomicsDocumentId}.pdf`,
      checksum: randomUUID(),
      contentType: "application/pdf",
      sizeBytes: 2048,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const genomicsJobId = randomUUID();
    await context.db.insert(documentProcessingJobs).values({
      id: genomicsJobId,
      documentId: genomicsDocumentId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });

    await context.db.insert(documentInsights).values({
      jobId: genomicsJobId,
      documentId: genomicsDocumentId,
      patientId,
      extractedText:
        "Tumor site: Lung adenocarcinoma\nSpecimen ID: LUNG-20260809 FFPE lung tissue.\nGenomics findings for integration test.",
      insightMetadata: JSON.stringify({
        clinicalVerification: {
          status: "clinician_verified",
          scope: "source_fact_by_fact",
          version: 1,
        },
      }),
      reviewedAt: now,
      reviewedBy: reviewerId,
      createdAt: now,
      updatedAt: now,
    });
  }

  async function expectResponseStatus(
    action: Promise<unknown>,
    expectedStatus: number,
  ) {
    try {
      await action;
      throw new Error("Expected action to throw a Response");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      expect((error as Response).status).toBe(expectedStatus);
    }
  }

  it("creates a proxy patient and profile rows", async () => {
    const caregiverId = await seedCaregiver();

    const proxyPatientId = await createProxyPatient({
      caregiverId,
      name: "Proxy Integration Patient",
      dateOfBirth: "1978-04-03",
      primaryDiagnosis: "Breast Cancer",
      diagnosisStage: "Stage II",
      preferredLanguage: "en",
    });

    const createdUser = await context.db.query.user.findFirst({
      where: eq(user.id, proxyPatientId),
    });
    const createdProfile = await context.db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, proxyPatientId),
    });

    expect(createdUser?.isProxy).toBe(true);
    expect(createdUser?.proxyOwnerId).toBe(caregiverId);
    expect(createdProfile?.preferredName).toBe("Proxy Integration Patient");
    expect(createdProfile?.primaryDiagnosis).toBe("Breast Cancer");
  });

  it("resolves proxy dashboard access context for the owning caregiver", async () => {
    const caregiverId = await seedCaregiver();
    const proxyPatientId = await createProxyPatient({
      caregiverId,
      name: "Dashboard Proxy",
      preferredLanguage: "en",
      primaryDiagnosis: "Lung Cancer",
    });

    const proxyContext = await resolveProxyContext(caregiverId, proxyPatientId);
    const profile = await context.db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, proxyPatientId),
    });

    expect(proxyContext.proxyPatient.id).toBe(proxyPatientId);
    expect(proxyContext.billingUserId).toBe(caregiverId);
    expect(profile?.preferredName).toBe("Dashboard Proxy");
  });

  it("charges the caregiver when triggering proxy AI work", async () => {
    const caregiverId = await seedCaregiver();
    const proxyPatientId = await createProxyPatient({
      caregiverId,
      name: "AI Billing Proxy",
      preferredLanguage: "en",
    });
    await seedTumorBoardSourceDocuments(proxyPatientId, caregiverId);

    const sources = await getTumorBoardSources(proxyPatientId);
    expect(sources.pathologyReport).toBeTruthy();
    expect(sources.genomicsReport).toBeTruthy();

    const result = await startMolecularTumorBoardTask(context.env, {
      patientId: proxyPatientId,
      billingUserId: caregiverId,
      userRole: CAREGIVER_ROLE_VALUES[2],
      sources,
      language: "en",
    });

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, result.taskId),
    });

    expect(paymentRecord?.userId).toBe(caregiverId);
    expect(paymentRecord?.userId).not.toBe(proxyPatientId);
  });

  it("rejects proxy access for non-owner caregivers", async () => {
    const ownerId = await seedCaregiver();
    const nonOwnerId = await seedCaregiver();
    const proxyPatientId = await createProxyPatient({
      caregiverId: ownerId,
      name: "Ownership Guard Proxy",
      preferredLanguage: "en",
    });

    await expectResponseStatus(
      resolveProxyContext(nonOwnerId, proxyPatientId),
      403,
    );
  });

  it("soft-deletes proxy patients", async () => {
    const caregiverId = await seedCaregiver();
    const proxyPatientId = await createProxyPatient({
      caregiverId,
      name: "Delete Proxy",
      preferredLanguage: "en",
    });

    await deleteProxyPatient(caregiverId, proxyPatientId);

    const deletedUser = await context.db.query.user.findFirst({
      where: eq(user.id, proxyPatientId),
    });

    expect(deletedUser?.banned).toBe(true);
    expect(deletedUser?.banReason).toBe("proxy_deleted");
  });

  it("returns 429 after creating 20 proxy patients for one caregiver", async () => {
    const caregiverId = await seedCaregiver();

    for (let index = 0; index < MAX_PROXY_PATIENTS_PER_CAREGIVER; index += 1) {
      await createProxyPatient({
        caregiverId,
        name: `Proxy ${index + 1}`,
        preferredLanguage: "en",
      });
    }

    await expectResponseStatus(
      createProxyPatient({
        caregiverId,
        name: "Proxy 21",
        preferredLanguage: "en",
      }),
      429,
    );
  });

  it("blocks authenticated proxy users in auth guard", async () => {
    vi.resetModules();

    const mockGetSession = vi.fn().mockResolvedValue({
      user: {
        id: "proxy-session-user",
        role: "patient",
        isProxy: true,
      },
      session: {
        id: "proxy-session-id",
      },
    });

    vi.doMock("~/lib/auth/auth.server", () => ({
      serverAuth: {
        api: {
          getSession: mockGetSession,
        },
      },
    }));
    vi.doMock("~/lib/env.server", () => ({
      env: {
        SESSION_FRESH_AGE_SECONDS: 0,
      },
    }));

    const { requireUser: mockedRequireUser } = await import(
      "~/middlewares/auth-guard"
    );

    try {
      await mockedRequireUser(new Headers({ accept: "application/json" }));
      throw new Error("Expected requireUser to throw");
    } catch (error) {
      expect(error).toMatchObject({
        type: "DataWithResponseInit",
        data: {
          errorCode: "proxy_authentication_forbidden",
        },
        init: {
          status: 403,
        },
      });
    } finally {
      vi.doUnmock("~/lib/auth/auth.server");
      vi.doUnmock("~/lib/env.server");
      vi.resetModules();
    }
  });
});
