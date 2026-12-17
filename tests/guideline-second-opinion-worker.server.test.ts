import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  creditBalances,
  creditTransactions,
  guidelineJobs,
  jobPaymentRecords,
  patientContextSnapshots,
  patientSelfReports,
  user,
} from "~/lib/database/schema";
import {
  enqueueGuidelineAnalysisJobWithReservedPayment,
  scheduleGuidelineAnalysisJob,
} from "~/lib/services/guideline-worker.server";
import { refundPaymentRecord } from "~/lib/services/payment-gate.server";
import {
  enqueueSecondOpinionJobWithReservedPayment,
  scheduleSecondOpinionJob,
} from "~/lib/services/second-opinion-worker.server";

import { createTestContext } from "./utils/test-env";

type CapturedWorkerRequest = {
  url: string;
  body: Record<string, unknown>;
};

function createJobEchoService(
  requests: CapturedWorkerRequest[],
  fallbackJobId: string,
  context?: Awaited<ReturnType<typeof createTestContext>>,
): Fetcher {
  return {
    async fetch(input: string | Request, init?: RequestInit) {
      const request =
        input instanceof Request ? input : new Request(input, init);
      const body = (await request.json()) as Record<string, unknown>;
      requests.push({ url: request.url, body });

      const jobId = typeof body.jobId === "string" ? body.jobId : fallbackJobId;
      const contextHash =
        typeof body.contextHash === "string"
          ? body.contextHash
          : typeof body.snapshotHash === "string"
            ? body.snapshotHash
            : "ctx-worker";
      if (context && typeof body.patientId === "string") {
        const now = new Date();
        await context.db
          .insert(guidelineJobs)
          .values({
            id: jobId,
            patientId: body.patientId,
            type: request.url.endsWith("second-opinion")
              ? "second-opinion"
              : "analysis",
            guidelineId:
              typeof body.guidelineId === "string"
                ? body.guidelineId
                : undefined,
            contextHash,
            status: "queued",
            createdAt: now,
            updatedAt: now,
            queuedAt: now,
          })
          .onConflictDoNothing();
      }
      return Response.json({
        jobId,
        queued: true,
        cached: false,
        contextHash,
      });
    },
    connect() {
      throw new Error("service stub connect not implemented");
    },
  } as unknown as Fetcher;
}

describe("paid guideline and second-opinion worker services", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    await context.db.delete(creditTransactions).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(patientSelfReports).run();
    await context.db.delete(user).run();
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  it("passes the pre-reserved job id when scheduling guideline analysis", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
      context,
    );
    const patientId = await seedPaidPatientWithContext();

    const result = await scheduleGuidelineAnalysisJob(context.env, {
      patientId,
      guidelineId: "current-care-plan",
      userId: patientId,
      userRole: "patient",
      force: true,
      language: "en",
    });

    expect(requests).toHaveLength(1);
    const jobId = requests[0]?.body.jobId;
    expect(jobId).toEqual(expect.any(String));
    expect(result.jobId).toBe(jobId);
    await expectPaymentLinkedToReservedJob(
      result.paymentRecordId,
      jobId as string,
      "guideline_analysis",
    );
  });

  it("keeps a failed guideline refund isolated from a new forced rerun", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
      context,
    );
    const patientId = await seedPaidPatientWithContext();

    const failed = await scheduleGuidelineAnalysisJob(context.env, {
      patientId,
      guidelineId: "current-care-plan",
      userId: patientId,
      userRole: "patient",
      force: true,
      language: "en",
    });
    expect(failed.paymentRecordId).toEqual(expect.any(String));
    await context.db
      .update(guidelineJobs)
      .set({ status: "failed" })
      .where(eq(guidelineJobs.id, failed.jobId));
    await refundPaymentRecord(
      failed.paymentRecordId as string,
      "test_terminal_failure",
    );

    const rerun = await scheduleGuidelineAnalysisJob(context.env, {
      patientId,
      guidelineId: "current-care-plan",
      userId: patientId,
      userRole: "patient",
      force: true,
      language: "en",
    });

    expect(rerun.jobId).not.toBe(failed.jobId);
    expect(rerun.paymentRecordId).not.toBe(failed.paymentRecordId);
    const payments = await context.db.select().from(jobPaymentRecords);
    expect(
      payments.find((payment) => payment.id === failed.paymentRecordId)
        ?.paymentStatus,
    ).toBe("refunded");
    expect(
      payments.find((payment) => payment.id === rerun.paymentRecordId)
        ?.paymentStatus,
    ).toBe("reserved");
    expect(requests.map((entry) => entry.body.jobId)).toEqual([
      failed.jobId,
      rerun.jobId,
    ]);
  });

  it("enqueues guideline analysis with a pre-reserved run-all job id", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        GUIDELINE_SERVICE: Fetcher;
      }
    ).GUIDELINE_SERVICE = createJobEchoService(
      requests,
      "worker-generated-guideline",
    );
    const patientId = await seedPaidPatientWithContext();
    const jobId = randomUUID();

    const result = await enqueueGuidelineAnalysisJobWithReservedPayment(
      context.env,
      {
        jobId,
        patientId,
        guidelineId: "current-care-plan",
        audience: "caregiver",
        language: "en",
      },
    );

    expect(result.jobId).toBe(jobId);
    expect(requests[0]?.body.jobId).toBe(jobId);
    expect(await context.db.select().from(jobPaymentRecords)).toEqual([]);
  });

  it("passes the pre-reserved job id when scheduling second opinion", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        SECOND_OPINION_SERVICE: Fetcher;
      }
    ).SECOND_OPINION_SERVICE = createJobEchoService(
      requests,
      "worker-generated-second-opinion",
      context,
    );
    const patientId = await seedPaidPatientWithContext();

    const result = await scheduleSecondOpinionJob(context.env, {
      patientId,
      guidelineId: "current-care-plan",
      userId: patientId,
      userRole: "patient",
      language: "en",
    });

    expect(requests).toHaveLength(1);
    const jobId = requests[0]?.body.jobId;
    expect(jobId).toEqual(expect.any(String));
    expect(result.jobId).toBe(jobId);
    await expectPaymentLinkedToReservedJob(
      result.paymentRecordId,
      jobId as string,
      "second_opinion",
    );
  });

  it("enqueues second opinion with a pre-reserved run-all job id", async () => {
    const requests: CapturedWorkerRequest[] = [];
    (
      context.env as Env & {
        SECOND_OPINION_SERVICE: Fetcher;
      }
    ).SECOND_OPINION_SERVICE = createJobEchoService(
      requests,
      "worker-generated-second-opinion",
    );
    const patientId = await seedPaidPatientWithContext();
    const jobId = randomUUID();

    const result = await enqueueSecondOpinionJobWithReservedPayment(
      context.env,
      {
        jobId,
        patientId,
        guidelineId: "current-care-plan",
        language: "en",
      },
    );

    expect(result.jobId).toBe(jobId);
    expect(requests[0]?.body.jobId).toBe(jobId);
    expect(await context.db.select().from(jobPaymentRecords)).toEqual([]);
  });

  it("requires a resolved tumor type before reserving credits for a new grounded second opinion", async () => {
    const patientId = await seedPaidPatientWithContext();
    const env = { ...context.env, GROUNDED_EVIDENCE_V1_SECOND_OPINION: "true" };
    await expect(
      scheduleSecondOpinionJob(env, {
        patientId,
        guidelineId: "client-supplied label",
        userId: patientId,
        userRole: "patient",
        language: "en",
      }),
    ).rejects.toThrow("condition_confirmation_required");
    expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(0);
  });

  async function seedPaidPatientWithContext() {
    const patientId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      name: "Paid Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Fatigue",
      severity: "Moderate",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(creditBalances).values({
      userId: patientId,
      balance: CREDITS_PER_ANALYSIS * 2,
      reservedBalance: 0,
      lifetimePurchased: CREDITS_PER_ANALYSIS * 2,
      lifetimeUsed: 0,
      freeTrialUsed: 999,
      createdAt: now,
      updatedAt: now,
    });

    return patientId;
  }

  async function expectPaymentLinkedToReservedJob(
    paymentRecordId: string | null,
    jobId: string,
    serviceType: "guideline_analysis" | "second_opinion",
  ) {
    expect(paymentRecordId).toEqual(expect.any(String));

    const paymentRecord = await context.db.query.jobPaymentRecords.findFirst({
      where: (table, { eq }) => eq(table.id, paymentRecordId as string),
    });
    expect(paymentRecord?.jobId).toBe(jobId);
    expect(paymentRecord?.serviceType).toBe(serviceType);
    expect(paymentRecord?.paymentStatus).toBe("reserved");

    const reservation = await context.db.query.creditTransactions.findFirst({
      where: (table, { and, eq }) =>
        and(eq(table.jobId, jobId), eq(table.type, "reservation")),
    });
    expect(reservation?.serviceType).toBe(serviceType);
  }
});
