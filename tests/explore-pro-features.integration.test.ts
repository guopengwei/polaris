import { randomUUID } from "node:crypto";
import { assertLlmJobQueueMessage } from "@workers/shared/queues";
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
import adminDefaults from "~/lib/auth/admin-defaults.json";
import {
  HIS_EXPORT_CREDITS,
  PATIENT_EDUCATION_CREDITS,
} from "~/lib/constants/credits";
import {
  creditBalances,
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";
import { updateAdminCaregiver } from "~/lib/services/admin-caregivers.server";
import { addCredits, getCreditBalance } from "~/lib/services/credits.server";
import { createProxyPatient } from "~/lib/services/proxy-patient.server";
import { createTestContext } from "./utils/test-env";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockRecordAiLanguageResolution = vi.fn();
const mockGetPatientGuidelineStatus = vi.fn();
const mockListDeepSearchReports = vi.fn();
const mockGetLatestTrialMatchingJob = vi.fn();
const mockListMolecularTumorBoardTasks = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
  isUserProfessional: (user: { isProfessional?: boolean }) =>
    Boolean(user?.isProfessional),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: mockGetMergedDictionary,
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: mockRecordAiLanguageResolution,
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientGuidelineStatus: mockGetPatientGuidelineStatus,
}));

vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: mockListDeepSearchReports,
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: mockGetLatestTrialMatchingJob,
  triggerTrialMatchingJob: vi.fn(),
}));

vi.mock("~/lib/services/molecular-tumor-board.server", () => ({
  listMolecularTumorBoardTasks: mockListMolecularTumorBoardTasks,
  getTumorBoardSources: vi.fn(),
  startMolecularTumorBoardTask: vi.fn(),
}));

vi.mock("~/routes/dashboard/explore", () => ({
  default: () => null,
  meta: () => [{ title: "Explore" }],
  resolveSecondOpinionStatus: vi.fn(() => ({
    state: "not_started",
    updatedAt: null,
  })),
  resolveUpdatedAt: vi.fn(() => null),
}));

describe("professional caregiver explore integration", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    context.queues.proReports.drain();
    context.queues.pdf.drain();

    mockResolveRequestLanguage.mockResolvedValue({ language: "en" });
    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      source: "stored_preference",
    });
    mockGetMergedDictionary.mockReturnValue({
      common: {
        ...en.common,
        messages: {
          invalidRequest: "Invalid request",
        },
      },
      errors: {
        serverConfiguration: "Server configuration error",
        unexpected: "Unexpected",
      },
    });
    mockGetPatientGuidelineStatus.mockResolvedValue({
      state: "not_started",
      guidelineId: null,
      updatedAt: null,
    });
    mockListDeepSearchReports.mockResolvedValue([]);
    mockGetLatestTrialMatchingJob.mockResolvedValue(null);
    mockListMolecularTumorBoardTasks.mockResolvedValue([]);
  });

  it("schedules HIS export, reserves credits, and enqueues a pro-reports job", async () => {
    const caregiver = await seedCaregiver(context, { isProfessional: true });
    const proxyPatientId = await createProxyPatient({
      caregiverId: caregiver.id,
      name: "Proxy Patient HIS",
      dateOfBirth: "1980-01-01",
      primaryDiagnosis: "Lung cancer",
      diagnosisStage: "Stage IIIA",
      preferredLanguage: "en",
    });
    await seedSnapshot(context, proxyPatientId);
    const guidelineJobId = await seedCompletedGuidelineJob(
      context,
      proxyPatientId,
    );

    await exhaustFreeTrialCredits(context, caregiver.id);
    await addCredits(caregiver.id, 20, randomUUID());
    mockRequireUser.mockResolvedValue({ user: caregiver });

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "scheduleHisExport");
    formData.set("guidelineJobId", guidelineJobId);

    const result = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy/explore",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId },
      context: { cloudflare: { env: context.env } },
    } as never)) as {
      data: { success: boolean; jobId: string };
    };

    expect(result.data.success).toBe(true);

    const job = await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, result.data.jobId),
    });
    expect(job).toMatchObject({
      worker: "pro-reports",
      jobType: "his_export",
      patientId: proxyPatientId,
      requestedBy: caregiver.id,
      status: "queued",
    });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, result.data.jobId),
    });
    expect(payment).toMatchObject({
      userId: caregiver.id,
      serviceType: "his_export",
      paymentStatus: "reserved",
      creditsCharged: HIS_EXPORT_CREDITS,
    });
    const balance = await getCreditBalance(caregiver.id);
    expect(balance.balance).toBe(20 - HIS_EXPORT_CREDITS);
    expect(balance.reservedBalance).toBe(HIS_EXPORT_CREDITS);
    expect(context.queues.proReports.drain()).toHaveLength(1);
  });

  it("schedules patient education, reserves credits, and enqueues a pro-reports job", async () => {
    const caregiver = await seedCaregiver(context, { isProfessional: true });
    const proxyPatientId = await createProxyPatient({
      caregiverId: caregiver.id,
      name: "Proxy Patient Education",
      dateOfBirth: "1979-03-21",
      primaryDiagnosis: "Breast cancer",
      diagnosisStage: "Stage II",
      preferredLanguage: "en",
    });
    await seedSnapshot(context, proxyPatientId);

    await exhaustFreeTrialCredits(context, caregiver.id);
    await addCredits(caregiver.id, 20, randomUUID());
    mockRequireUser.mockResolvedValue({ user: caregiver });

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "schedulePatientEducation");

    const result = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy/explore",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId },
      context: { cloudflare: { env: context.env } },
    } as never)) as {
      data: {
        success: boolean;
        jobId: string;
      };
    };

    expect(result.data.success).toBe(true);

    const job = await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, result.data.jobId),
    });
    expect(job).toMatchObject({
      worker: "pro-reports",
      jobType: "patient_education",
      patientId: proxyPatientId,
      requestedBy: caregiver.id,
      status: "queued",
    });

    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, result.data.jobId),
    });
    expect(payment).toMatchObject({
      userId: caregiver.id,
      serviceType: "patient_education",
      paymentStatus: "reserved",
      creditsCharged: PATIENT_EDUCATION_CREDITS,
    });

    const balance = await getCreditBalance(caregiver.id);
    expect(balance.balance).toBe(20 - PATIENT_EDUCATION_CREDITS);
    expect(balance.reservedBalance).toBe(PATIENT_EDUCATION_CREDITS);

    const queued = context.queues.proReports.drain();
    expect(queued).toHaveLength(1);
    const message = assertLlmJobQueueMessage(queued[0]);
    expect(message.worker).toBe("pro-reports");
    expect(message.jobId).toBe(result.data.jobId);
  });

  it("rejects HIS export for non-professional caregivers via the route action", async () => {
    const caregiver = await seedCaregiver(context, { isProfessional: false });
    const proxyPatientId = await createProxyPatient({
      caregiverId: caregiver.id,
      name: "Proxy Patient Blocked",
      dateOfBirth: "1985-06-30",
      primaryDiagnosis: "Colon cancer",
      diagnosisStage: "Stage II",
      preferredLanguage: "en",
    });
    await seedSnapshot(context, proxyPatientId);
    const guidelineJobId = await seedCompletedGuidelineJob(
      context,
      proxyPatientId,
    );

    mockRequireUser.mockResolvedValue({ user: caregiver });

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "scheduleHisExport");
    formData.set("guidelineJobId", guidelineJobId);

    await expect(
      action({
        request: new Request(
          "https://polaris.test/dashboard/managed-patients/proxy/explore",
          { method: "POST", body: formData },
        ),
        params: { proxyPatientId },
        context: { cloudflare: { env: context.env } },
      } as never),
    ).rejects.toMatchObject({ status: 403 });
    expect(context.queues.proReports.drain()).toHaveLength(0);
  });

  it("hides professional loader data after revocation while keeping existing jobs", async () => {
    const caregiver = await seedCaregiver(context, { isProfessional: true });
    const proxyPatientId = await createProxyPatient({
      caregiverId: caregiver.id,
      name: "Proxy Patient Revoked",
      dateOfBirth: "1970-09-18",
      primaryDiagnosis: "Breast cancer",
      diagnosisStage: "Stage I",
      preferredLanguage: "en",
    });
    await seedSnapshot(context, proxyPatientId);

    await exhaustFreeTrialCredits(context, caregiver.id);
    await addCredits(caregiver.id, 20, randomUUID());
    mockRequireUser.mockResolvedValue({ user: caregiver });

    const { action, loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "schedulePatientEducation");

    const actionResult = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy/explore",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId },
      context: { cloudflare: { env: context.env } },
    } as never)) as {
      data: {
        success: boolean;
        jobId: string;
      };
    };

    expect(actionResult.data.success).toBe(true);

    await updateAdminCaregiver({
      caregiverId: caregiver.id,
      adminId: adminDefaults.id,
      isProfessional: false,
    });

    mockRequireUser.mockResolvedValue({
      user: {
        ...caregiver,
        isProfessional: false,
      },
    });

    const loaderResult = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy/explore",
      ),
      params: { proxyPatientId },
    } as never)) as {
      data: {
        isProfessional: boolean;
        latestGuideline: unknown;
        hisExportJob: unknown;
        patientEducationJob: unknown;
      };
    };

    expect(loaderResult.data.isProfessional).toBe(false);
    expect(loaderResult.data.latestGuideline).toBeNull();
    expect(loaderResult.data.hisExportJob).toBeNull();
    expect(loaderResult.data.patientEducationJob).toBeNull();

    const persistedJob = await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, actionResult.data.jobId),
    });
    expect(persistedJob?.jobType).toBe("patient_education");
  });
});

async function seedCaregiver(
  context: Awaited<ReturnType<typeof createTestContext>>,
  input: { isProfessional: boolean },
) {
  const caregiverId = randomUUID();
  const now = new Date();
  const caregiver = {
    id: caregiverId,
    name: "Professional Caregiver",
    email: `${caregiverId}@example.com`,
    emailVerified: true,
    image: null,
    role: "caregiver_oncologist",
    preferredLanguage: "en",
    isProxy: false,
    proxyOwnerId: null,
    isProfessional: input.isProfessional,
    professionalGrantedBy: input.isProfessional ? adminDefaults.id : null,
    professionalGrantedAt: input.isProfessional ? now : null,
    banned: false,
    banReason: null,
    banExpires: null,
    createdAt: now,
    updatedAt: now,
  } as const;

  await context.db.insert(user).values(caregiver);

  return caregiver;
}

async function seedCompletedGuidelineJob(
  context: Awaited<ReturnType<typeof createTestContext>>,
  patientId: string,
) {
  const jobId = randomUUID();
  const now = new Date();

  await context.db.insert(guidelineJobs).values({
    id: jobId,
    type: "analysis",
    patientId,
    guidelineId: "nccn_nsclc_v1",
    audience: "caregiver",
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

  return jobId;
}

async function seedSnapshot(
  context: Awaited<ReturnType<typeof createTestContext>>,
  patientId: string,
) {
  const now = new Date();
  await context.db.insert(patientContextSnapshots).values({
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
}

async function exhaustFreeTrialCredits(
  context: Awaited<ReturnType<typeof createTestContext>>,
  userId: string,
) {
  await getCreditBalance(userId);
  await context.db
    .update(creditBalances)
    .set({
      freeTrialUsed: 200,
      updatedAt: new Date(),
    })
    .where(eq(creditBalances.userId, userId));
}
