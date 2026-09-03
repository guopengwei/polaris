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
import {
  guidelineJobs,
  jobPaymentRecords,
  patientCaregivers,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

const mockRequireUser = vi.fn();
vi.mock("~/middlewares/auth-guard", () => ({ requireUser: mockRequireUser }));

describe("granted-patient professional tools", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });
  afterAll(() => {
    context.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });
  beforeEach(async () => {
    vi.clearAllMocks();
    context.queues.proReports.drain();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(patientCaregivers).run();
    await context.db.delete(user).run();
  });

  it("schedules a confirmed-Manage clinician report against the clinician wallet", async () => {
    const patientId = randomUUID();
    const clinicianId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values([
      {
        id: patientId,
        email: "patient-pro@example.com",
        name: "Patient",
        emailVerified: true,
        role: "patient",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: clinicianId,
        email: "clinician-pro@example.com",
        name: "Clinician",
        emailVerified: true,
        role: "caregiver_oncologist",
        isProfessional: true,
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(patientCaregivers).values({
      id: randomUUID(),
      patientId,
      caregiverId: clinicianId,
      status: "accepted",
      role: "manage",
      accessLevel: "edit",
      manageConfirmedAt: now,
      manageConfirmedBy: patientId,
      invitedAt: now,
      acceptedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientContextSnapshots).values({
      id: randomUUID(),
      patientId,
      snapshotLevel: "full",
      schemaVersion: 1,
      inputHash: "support-pro-snapshot",
      documentIds: "[]",
      documentCount: 0,
      summary: "{}",
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    const guidelineJobId = randomUUID();
    await context.db.insert(guidelineJobs).values({
      id: guidelineJobId,
      type: "analysis",
      patientId,
      guidelineId: "nccn_nsclc_v1",
      audience: "caregiver",
      contextHash: "ctx-guideline",
      language: "en",
      status: "completed",
      attempts: 1,
      maxAttempts: 5,
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const clinician = await context.db.query.user.findFirst({
      where: eq(user.id, clinicianId),
    });
    mockRequireUser.mockResolvedValue({ user: clinician });

    const { action } = await import(
      "~/routes/dashboard/support.patients.$patientId/professional-tools"
    );
    const formData = new FormData();
    formData.set("intent", "scheduleHisExport");
    formData.set("guidelineJobId", guidelineJobId);
    const response = (await action({
      request: new Request("https://polaris.test/professional-tools", {
        method: "POST",
        body: formData,
      }),
      params: { patientId },
      context: { cloudflare: { env: context.env } },
    } as never)) as { data: { success: boolean; jobId: string } };

    expect(response.data.success).toBe(true);
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, response.data.jobId),
    });
    expect(payment?.userId).toBe(clinicianId);
    expect(context.queues.proReports.drain()).toHaveLength(1);
  });
});
