import { randomUUID } from "node:crypto";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  jobPaymentRecords,
  llmJobs,
  patientProfiles,
  user,
} from "~/lib/database/schema";

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
}));

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = {
        generateContent: generateContentMock,
      };
    },
  };
});

import proReportsWorker, {
  computeProReportRetryDelaySeconds,
  isRetryableProReportError,
} from "../../workers/pro-reports";
import { createTestContext } from "../utils/test-env";

type TestContext = Awaited<ReturnType<typeof createTestContext>>;

describe("pro-reports canonical worker runtime", () => {
  let context: TestContext;

  beforeEach(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    generateContentMock.mockReset();
  });

  afterEach(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("completes patient education, stores the artifact, and settles payment", async () => {
    const patientId = await seedPatientWithProfile(context);
    const { jobId, traceId } = await seedProReportJob(context, {
      patientId,
    });
    generateContentMock.mockResolvedValue({
      text: "# Your care guide\n\nPlain-language guidance.",
    });
    const delivery = createDelivery(jobId, traceId);

    await proReportsWorker.queue(delivery.batch, context.env);

    const job = await readJob(context, jobId);
    const payment = await readPayment(context, jobId);
    const artifact = await context.env.R2.get(
      `pro-reports/patient-education/${jobId}.md`,
    );

    expect(job?.status).toBe("completed");
    expect(job?.resultRef).toBe(`pro-reports/patient-education/${jobId}.md`);
    expect(payment?.paymentStatus).toBe("charged");
    expect(await artifact?.text()).toContain("Your care guide");
    expect(context.queues.pdf.drain()).toHaveLength(1);
    expect(delivery.ack).toHaveBeenCalledTimes(1);
    expect(delivery.retry).not.toHaveBeenCalled();
  });

  it("reschedules transient provider failures with bounded backoff", async () => {
    const patientId = await seedPatientWithProfile(context);
    const { jobId, traceId } = await seedProReportJob(context, {
      patientId,
    });
    const failure = Object.assign(new Error("provider unavailable"), {
      status: 503,
    });
    generateContentMock.mockRejectedValue(failure);
    const delivery = createDelivery(jobId, traceId);
    const startedAt = Date.now();

    await proReportsWorker.queue(delivery.batch, context.env);

    const job = await readJob(context, jobId);
    const payment = await readPayment(context, jobId);

    expect(job?.status).toBe("queued");
    expect(job?.attempt).toBe(1);
    expect(job?.lastError).toContain("provider unavailable");
    expect(job?.availableAt?.getTime()).toBeGreaterThanOrEqual(
      startedAt + 29_000,
    );
    expect(["reserved", "free_trial"]).toContain(payment?.paymentStatus);
    expect(delivery.retry).toHaveBeenCalledWith({ delaySeconds: 30 });
    expect(delivery.ack).not.toHaveBeenCalled();
  });

  it("fails invalid canonical payloads without retrying", async () => {
    const patientId = await seedPatientWithProfile(context);
    const { jobId, traceId } = await seedProReportJob(context, {
      patientId,
      payload: { language: "en" },
    });
    const delivery = createDelivery(jobId, traceId);

    await proReportsWorker.queue(delivery.batch, context.env);

    const job = await readJob(context, jobId);
    const payment = await readPayment(context, jobId);

    expect(job?.status).toBe("failed");
    expect(job?.lastError).toContain("INVALID_PATIENT_EDUCATION_PAYLOAD");
    expect(payment?.paymentStatus).toBe("refunded");
    expect(generateContentMock).not.toHaveBeenCalled();
    expect(delivery.ack).toHaveBeenCalledTimes(1);
    expect(delivery.retry).not.toHaveBeenCalled();
  });

  it("fails a retryable error after the canonical attempt cap", async () => {
    const patientId = await seedPatientWithProfile(context);
    const { jobId, traceId } = await seedProReportJob(context, {
      patientId,
      maxAttempts: 1,
    });
    generateContentMock.mockRejectedValue(new Error("network reset"));
    const delivery = createDelivery(jobId, traceId);

    await proReportsWorker.queue(delivery.batch, context.env);

    const job = await readJob(context, jobId);
    const payment = await readPayment(context, jobId);

    expect(job?.status).toBe("failed");
    expect(job?.attempt).toBe(1);
    expect(job?.lastError).toContain("network reset");
    expect(payment?.paymentStatus).toBe("refunded");
    expect(delivery.ack).toHaveBeenCalledTimes(1);
    expect(delivery.retry).not.toHaveBeenCalled();
  });

  it("settles a terminal redelivery without regenerating content", async () => {
    const patientId = await seedPatientWithProfile(context);
    const { jobId, traceId } = await seedProReportJob(context, {
      patientId,
    });
    const completedAt = new Date();
    await context.db
      .update(llmJobs)
      .set({
        status: "completed",
        resultRef: `pro-reports/patient-education/${jobId}.md`,
        completedAt,
        updatedAt: completedAt,
      })
      .where(eq(llmJobs.id, jobId));
    const delivery = createDelivery(jobId, traceId);

    await proReportsWorker.queue(delivery.batch, context.env);

    const payment = await readPayment(context, jobId);

    expect(payment?.paymentStatus).toBe("charged");
    expect(generateContentMock).not.toHaveBeenCalled();
    expect(delivery.ack).toHaveBeenCalledTimes(1);
    expect(delivery.retry).not.toHaveBeenCalled();
  });

  it("recovers a lost queued delivery during the scheduled sweep", async () => {
    const now = Date.now();
    const patientId = await seedPatientWithProfile(context);
    const staleAt = new Date(now - 6 * 60_000);
    const { jobId } = await seedProReportJob(context, {
      patientId,
      queuedAt: staleAt,
    });

    await proReportsWorker.scheduled(
      {
        scheduledTime: now,
        cron: "*/5 * * * *",
      } as ScheduledEvent,
      context.env,
    );

    const job = await readJob(context, jobId);
    const recovered = context.queues.proReports.drain();

    expect(job?.status).toBe("queued");
    expect(job?.sweepAttempts).toBe(1);
    expect(recovered).toHaveLength(1);
    expect(recovered[0]).toEqual(
      expect.objectContaining({
        jobId,
        worker: "pro-reports",
        jobType: "patient_education",
      }),
    );
  });

  it("refunds terminal payments when the scheduled sweep exhausts recovery", async () => {
    const now = Date.now();
    const patientId = await seedPatientWithProfile(context);
    const staleAt = new Date(now - 6 * 60_000);
    const { jobId } = await seedProReportJob(context, {
      patientId,
      queuedAt: staleAt,
      sweepAttempts: 3,
    });

    await proReportsWorker.scheduled(
      {
        scheduledTime: now,
        cron: "*/5 * * * *",
      } as ScheduledEvent,
      context.env,
    );

    const job = await readJob(context, jobId);
    const payment = await readPayment(context, jobId);

    expect(job?.status).toBe("failed");
    expect(payment?.paymentStatus).toBe("refunded");
    expect(context.queues.proReports.drain()).toHaveLength(0);
  });

  it("caps exponential retry delays", () => {
    expect([1, 2, 3, 4, 5].map(computeProReportRetryDelaySeconds)).toEqual([
      30, 60, 120, 240, 300,
    ]);
    expect(computeProReportRetryDelaySeconds(100)).toBe(300);
  });

  it("classifies provider and validation errors for retry", () => {
    expect(
      isRetryableProReportError(
        Object.assign(new Error("timeout"), { status: 408 }),
      ),
    ).toBe(true);
    expect(
      isRetryableProReportError(
        Object.assign(new Error("rate limited"), { status: 429 }),
      ),
    ).toBe(true);
    expect(
      isRetryableProReportError(
        Object.assign(new Error("bad request"), { status: 400 }),
      ),
    ).toBe(false);
    expect(
      isRetryableProReportError(new Error("INVALID_PATIENT_EDUCATION_PAYLOAD")),
    ).toBe(false);
    expect(isRetryableProReportError(new Error("network reset"))).toBe(true);
  });
});

async function seedPatientWithProfile(context: TestContext): Promise<string> {
  const patientId = randomUUID();
  const now = new Date();

  await context.db.insert(user).values({
    id: patientId,
    email: `${patientId}@example.com`,
    name: "Pro Report Patient",
    preferredLanguage: "en",
    emailVerified: true,
    image: null,
    role: "patient",
    banned: false,
    banReason: null,
    banExpires: null,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(patientProfiles).values({
    patientId,
    preferredName: "Patient",
    preferredLanguage: "en",
    dateOfBirth: "1970-01-01",
    primaryDiagnosis: "Lung cancer",
    diagnosisStage: "II",
    careFacility: "Test Cancer Center",
    oncologyLead: "Dr Test",
    metadata: null,
    carePlanVersion: 1,
    createdAt: now,
    updatedAt: now,
  });

  return patientId;
}

async function seedProReportJob(
  context: TestContext,
  input: {
    patientId: string;
    payload?: Record<string, unknown>;
    maxAttempts?: number;
    sweepAttempts?: number;
    queuedAt?: Date;
  },
): Promise<{ jobId: string; traceId: string }> {
  const jobId = randomUUID();
  const traceId = randomUUID();
  const queuedAt = input.queuedAt ?? new Date();

  await createLlmJob(context.db, {
    id: jobId,
    worker: "pro-reports",
    jobType: "patient_education",
    patientId: input.patientId,
    requestedBy: input.patientId,
    phase: "default",
    priority: "interactive",
    maxAttempts: input.maxAttempts ?? 5,
    sweepAttempts: input.sweepAttempts ?? 0,
    traceId,
    idempotencyKey: `pro-report-runtime-${jobId}`,
    payload: input.payload ?? {
      patientId: input.patientId,
      userId: input.patientId,
      language: "en",
    },
    availableAt: queuedAt,
    queuedAt,
  });

  const now = new Date();
  await context.db.insert(jobPaymentRecords).values({
    id: randomUUID(),
    userId: input.patientId,
    serviceType: "patient_education",
    jobId,
    paymentStatus: "reserved",
    reservationTransactionId: null,
    creditsCharged: 9,
    metadata: null,
    createdAt: now,
    updatedAt: now,
  });

  return { jobId, traceId };
}

function createDelivery(jobId: string, traceId: string) {
  const ack = vi.fn();
  const retry = vi.fn();
  const message = {
    id: randomUUID(),
    timestamp: new Date(),
    attempts: 1,
    body: createLlmJobQueueMessage({
      jobId,
      worker: "pro-reports",
      jobType: "patient_education",
      phase: "default",
      attempt: 0,
      traceId,
    }),
    ack,
    retry,
  } as unknown as Message<unknown>;

  return {
    ack,
    retry,
    batch: {
      queue: "polaris-pro-reports-queue",
      messages: [message],
      metadata: {
        metrics: {
          backlogCount: 1,
          backlogBytes: 0,
        },
      },
      retryAll: vi.fn(),
      ackAll: vi.fn(),
    } as MessageBatch<unknown>,
  };
}

async function readJob(context: TestContext, jobId: string) {
  const [job] = await context.db
    .select()
    .from(llmJobs)
    .where(eq(llmJobs.id, jobId))
    .limit(1);
  return job;
}

async function readPayment(context: TestContext, jobId: string) {
  const [payment] = await context.db
    .select()
    .from(jobPaymentRecords)
    .where(
      and(
        eq(jobPaymentRecords.jobId, jobId),
        eq(jobPaymentRecords.serviceType, "patient_education"),
      ),
    )
    .limit(1);
  return payment;
}
