import { randomUUID } from "node:crypto";
import { createCampaignExportQueueMessage } from "@workers/shared/queues";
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
  campaignExportJobs,
  dataCampaigns,
  integrationDeadLetters,
  user,
} from "~/lib/database/schema";
import { DataExportError } from "~/lib/services/errors";
import { createTestContext } from "./utils/test-env";

vi.mock("~/lib/services/patient-data-export.server", () => ({
  generatePatientDataExport: vi.fn(),
}));

type ExportWorkerModule = typeof import("@workers/exports");
type ExportWorkerEnv = import("@workers/exports").ExportWorkerEnv;

const { generatePatientDataExport } = await import(
  "~/lib/services/patient-data-export.server"
);

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const context: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {},
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return context;
}

function createMessageBatch<T>(messages: T[]): MessageBatch<T> {
  return {
    queue: "polaris-campaign-exports",
    messages: messages.map((body) => ({
      id: randomUUID(),
      body,
      attempts: 0,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    })),
    metadata: {
      metrics: {
        backlogCount: messages.length,
        backlogBytes: 0,
      },
    },
    ackAll() {},
    retryAll() {},
  } as MessageBatch<T>;
}

describe("campaign export worker", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let env: ExportWorkerEnv;
  let worker: ExportWorkerModule["default"];
  let dispose: () => void;

  beforeAll(async () => {
    context = await createTestContext();
    dispose = context.dispose;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;
    env = context.env as ExportWorkerEnv;
    worker = (await import("@workers/exports")).default;
  });

  afterAll(() => {
    dispose?.();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    await context.db.delete(campaignExportJobs).run();
    await context.db.delete(integrationDeadLetters).run();
    await context.db.delete(dataCampaigns).run();
    await context.db.delete(user).run();
    context.queues.campaignExport.drain();
    vi.resetAllMocks();
  });

  async function seedJob() {
    const now = new Date();
    const patientId = randomUUID();
    const requesterId = patientId;
    const campaignId = randomUUID();
    const jobId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Export Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(dataCampaigns).values({
      id: campaignId,
      title: "Export Campaign",
      description: "Test data export flow",
      campaignType: "academic",
      organizationName: "Test Org",
      rewardType: "gift_card",
      rewardAmountCents: 1000,
      rewardCurrency: "USD",
      startDate: now.toISOString(),
      endDate: null,
      status: "active",
      eligibilityCriteria: "Has labs",
      dataSnapshotVersion: "v1",
      metadata: null,
      createdBy: null,
      approvedBy: null,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(campaignExportJobs).values({
      id: jobId,
      campaignId,
      status: "queued",
      requestedBy: requesterId,
      priority: "standard",
      recordCount: null,
      estimatedSizeBytes: null,
      exportUrl: null,
      validationReportKey: null,
      encryptionKeyId: null,
      errorCode: null,
      errorMessage: null,
      createdAt: now,
      startedAt: null,
      completedAt: null,
    });

    return { jobId, campaignId, patientId, requesterId };
  }

  it("processes a queued export job and marks it completed", async () => {
    const { jobId, campaignId, patientId, requesterId } = await seedJob();
    vi.mocked(generatePatientDataExport).mockImplementation(async () => {
      await context.db
        .update(campaignExportJobs)
        .set({
          status: "completed",
          recordCount: 7,
          executionToken: null,
          leaseExpiresAt: null,
          completedAt: new Date(),
        })
        .where(eq(campaignExportJobs.id, jobId));
      return {
        exportId: randomUUID(),
        recordCount: 7,
        sections: ["documents"],
        payload: {},
      };
    });

    const message = createCampaignExportQueueMessage({
      jobId,
      campaignId,
      patientId,
      requestedBy: requesterId,
      includeBiomarkers: true,
      includeDocuments: true,
      includeTimeline: false,
    });
    const batch = createMessageBatch([message]);
    const execution = createExecutionContext();

    await worker.queue(batch, env, execution);
    await execution.flush();

    expect(generatePatientDataExport).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId,
        campaignId,
        requestedBy: requesterId,
        metadata: expect.objectContaining({ jobId }),
      }),
      expect.anything(),
    );

    const updatedJob = await context.db.query.campaignExportJobs.findFirst({
      where: eq(campaignExportJobs.id, jobId),
    });
    expect(updatedJob?.status).toBe("completed");
    expect(updatedJob?.recordCount).toBe(7);
    expect(updatedJob?.completedAt).not.toBeNull();

    const [queuedMessage] = batch.messages;
    expect(queuedMessage?.ack).toHaveBeenCalledTimes(1);
    expect(queuedMessage?.retry).not.toHaveBeenCalled();
  });

  it("records a dead letter when exports fail with DataExportError", async () => {
    const { jobId, campaignId, patientId, requesterId } = await seedJob();
    vi.mocked(generatePatientDataExport).mockRejectedValue(
      new DataExportError("export_section_required", 422),
    );

    const message = createCampaignExportQueueMessage({
      jobId,
      campaignId,
      patientId,
      requestedBy: requesterId,
      includeDocuments: true,
      includeBiomarkers: true,
      includeTimeline: true,
    });
    const batch = createMessageBatch([message]);
    const execution = createExecutionContext();

    await worker.queue(batch, env, execution);
    await execution.flush();

    const updatedJob = await context.db.query.campaignExportJobs.findFirst({
      where: eq(campaignExportJobs.id, jobId),
    });
    expect(updatedJob?.status).toBe("failed");
    expect(updatedJob?.errorCode).toBe("export_section_required");
    expect(updatedJob?.completedAt).not.toBeNull();

    const deadLetters = await context.db.select().from(integrationDeadLetters);
    expect(deadLetters).toHaveLength(1);
    expect(deadLetters[0]?.queueName).toBe("polaris-campaign-exports");
    expect(deadLetters[0]?.payload).toContain(jobId);

    const [queuedMessage] = batch.messages;
    expect(queuedMessage?.ack).toHaveBeenCalledTimes(1);
    expect(queuedMessage?.retry).not.toHaveBeenCalled();
  });

  it("cancels an export job when consent is revoked", async () => {
    const { jobId, campaignId, patientId, requesterId } = await seedJob();
    vi.mocked(generatePatientDataExport).mockRejectedValue(
      new DataExportError("consent_required", 409),
    );

    const message = createCampaignExportQueueMessage({
      jobId,
      campaignId,
      patientId,
      requestedBy: requesterId,
      includeDocuments: true,
      includeBiomarkers: true,
      includeTimeline: true,
    });
    const batch = createMessageBatch([message]);
    const execution = createExecutionContext();

    await worker.queue(batch, env, execution);
    await execution.flush();

    const updatedJob = await context.db.query.campaignExportJobs.findFirst({
      where: eq(campaignExportJobs.id, jobId),
    });
    expect(updatedJob?.status).toBe("canceled");
    expect(updatedJob?.errorCode).toBe("CONSENT_REVOKED");

    const deadLetters = await context.db.select().from(integrationDeadLetters);
    expect(deadLetters).toHaveLength(0);

    const [queuedMessage] = batch.messages;
    expect(queuedMessage?.ack).toHaveBeenCalledTimes(1);
    expect(queuedMessage?.retry).not.toHaveBeenCalled();
  });

  it.each([null, "", "not-json", '{"patientId":"PRIVATE_SENTINEL"}'])(
    "does not let an invalid payload (%s) abort scheduled recovery",
    async (payload) => {
      const { jobId } = await seedJob();
      const now = new Date("2026-08-30T10:00:00.000Z");
      await context.db
        .update(campaignExportJobs)
        .set({ payload, createdAt: new Date(now.getTime() - 60_000) })
        .where(eq(campaignExportJobs.id, jobId));

      await expect(
        worker.scheduled(
          { scheduledTime: now.getTime(), cron: "* * * * *" } as ScheduledEvent,
          env,
        ),
      ).resolves.toBeUndefined();
      expect(context.queues.campaignExport.drain()).toEqual([]);
      const failedJob = await context.db.query.campaignExportJobs.findFirst({
        where: eq(campaignExportJobs.id, jobId),
      });
      expect(failedJob).toMatchObject({
        status: "failed",
        payload: null,
        errorCode: "QUEUE_PAYLOAD_INVALID",
        errorMessage: "Saved export request is missing or invalid.",
        lastDispatchError: "queue_payload_invalid",
        completedAt: now,
        updatedAt: now,
        dispatchAttempts: 0,
        queueEnqueuedAt: null,
      });
      // The next cron must not retry this unrecoverable job.
      await worker.scheduled(
        {
          scheduledTime: now.getTime() + 60_000,
          cron: "* * * * *",
        } as ScheduledEvent,
        env,
      );
      const unchanged = await context.db.query.campaignExportJobs.findFirst({
        where: eq(campaignExportJobs.id, jobId),
      });
      expect(unchanged).toEqual(failedJob);
      expect(context.queues.campaignExport.drain()).toEqual([]);
    },
  );

  it("recovers a campaign export persisted before queue delivery", async () => {
    const legacy = await seedJob();
    const { jobId, campaignId, patientId, requesterId } = await seedJob();
    const now = new Date("2026-08-30T10:00:00.000Z");
    await context.db
      .update(campaignExportJobs)
      .set({ createdAt: new Date(now.getTime() - 120_000) })
      .where(eq(campaignExportJobs.id, legacy.jobId));
    const payload = createCampaignExportQueueMessage({
      jobId,
      campaignId,
      patientId,
      requestedBy: requesterId,
      includeDocuments: true,
      includeBiomarkers: true,
      includeTimeline: true,
    });
    await context.db
      .update(campaignExportJobs)
      .set({
        payload: JSON.stringify(payload),
        createdAt: new Date(now.getTime() - 60_000),
        updatedAt: new Date(now.getTime() - 60_000),
        queueEnqueuedAt: null,
      })
      .where(eq(campaignExportJobs.id, jobId));

    await worker.scheduled(
      { scheduledTime: now.getTime(), cron: "* * * * *" } as ScheduledEvent,
      env,
    );

    expect(context.queues.campaignExport.drain()).toEqual([
      expect.objectContaining({ jobId, campaignId, patientId }),
    ]);
  });

  it.each(["processing", "canceled", "deleted"])(
    "skips a job that becomes %s after the recovery scan",
    async (status) => {
      const { jobId } = await seedJob();
      const now = new Date("2026-08-30T10:00:00.000Z");
      await context.db
        .update(campaignExportJobs)
        .set({ createdAt: new Date(now.getTime() - 60_000) })
        .where(eq(campaignExportJobs.id, jobId));

      const prepare = env.DB.prepare.bind(env.DB);
      const prepareSpy = vi
        .spyOn(env.DB, "prepare")
        .mockImplementation((query) => {
          const statement = prepare(query);
          if (
            query.startsWith('select "status", "payload", "queue_enqueued_at"')
          ) {
            // The candidate has already been selected; simulate a concurrent
            // consumer/cancellation before the dispatcher's second read.
            const bind = statement.bind.bind(statement);
            statement.bind = (...values) => {
              const bound = bind(...values);
              const raw = bound.raw.bind(bound);
              vi.spyOn(bound, "raw").mockImplementation(async () => {
                if (status === "deleted") {
                  await context.db
                    .delete(campaignExportJobs)
                    .where(eq(campaignExportJobs.id, jobId));
                } else {
                  await context.db
                    .update(campaignExportJobs)
                    .set({ status })
                    .where(eq(campaignExportJobs.id, jobId));
                }
                return raw();
              });
              return bound;
            };
          }
          return statement;
        });
      try {
        await worker.scheduled(
          { scheduledTime: now.getTime(), cron: "* * * * *" } as ScheduledEvent,
          env,
        );
      } finally {
        prepareSpy.mockRestore();
      }
      expect(context.queues.campaignExport.drain()).toEqual([]);
      const job = await context.db.query.campaignExportJobs.findFirst({
        where: eq(campaignExportJobs.id, jobId),
      });
      if (status === "deleted") expect(job).toBeUndefined();
      else expect(job).toMatchObject({ status, errorCode: null });
    },
  );
  it("retries transient failures with a new execution lease", async () => {
    const { jobId, campaignId, patientId, requesterId } = await seedJob();
    vi.mocked(generatePatientDataExport).mockRejectedValueOnce(
      new Error("transient D1 failure"),
    );
    vi.mocked(generatePatientDataExport).mockImplementation(async () => {
      await context.db
        .update(campaignExportJobs)
        .set({
          status: "completed",
          recordCount: 1,
          executionToken: null,
          leaseExpiresAt: null,
          completedAt: new Date(),
        })
        .where(eq(campaignExportJobs.id, jobId));
      return {
        exportId: "recovered",
        recordCount: 1,
        sections: [],
        payload: {},
      };
    });
    const message = createCampaignExportQueueMessage({
      jobId,
      campaignId,
      patientId,
      requestedBy: requesterId,
      includeDocuments: true,
      includeBiomarkers: true,
      includeTimeline: true,
    });
    const first = createMessageBatch([message]);
    const execution = createExecutionContext();
    await worker.queue(first, env, execution);
    expect(first.messages[0]?.retry).toHaveBeenCalledOnce();
    await context.db
      .update(campaignExportJobs)
      .set({ availableAt: null })
      .where(eq(campaignExportJobs.id, jobId));
    const retry = createMessageBatch([message]);
    await worker.queue(retry, env, execution);
    expect(retry.messages[0]?.ack).toHaveBeenCalledOnce();
    expect(generatePatientDataExport).toHaveBeenCalledTimes(2);
    expect(
      (
        await context.db.query.campaignExportJobs.findFirst({
          where: eq(campaignExportJobs.id, jobId),
        })
      )?.status,
    ).toBe("completed");
    expect(await context.db.select().from(integrationDeadLetters)).toHaveLength(
      0,
    );
  });

  it("reclaims abandoned processing jobs", async () => {
    const { jobId, campaignId, patientId, requesterId } = await seedJob();
    const message = createCampaignExportQueueMessage({
      jobId,
      campaignId,
      patientId,
      requestedBy: requesterId,
      includeDocuments: true,
      includeBiomarkers: true,
      includeTimeline: true,
    });
    await context.db
      .update(campaignExportJobs)
      .set({
        status: "processing",
        startedAt: new Date("2025-01-01"),
        queueEnqueuedAt: new Date("2025-01-01"),
        payload: JSON.stringify(message),
      })
      .where(eq(campaignExportJobs.id, jobId));
    vi.mocked(generatePatientDataExport).mockImplementation(async () => {
      await context.db
        .update(campaignExportJobs)
        .set({
          status: "completed",
          recordCount: 1,
          executionToken: null,
          leaseExpiresAt: null,
          completedAt: new Date(),
        })
        .where(eq(campaignExportJobs.id, jobId));
      return {
        exportId: "recovered",
        recordCount: 1,
        sections: [],
        payload: {},
      };
    });
    const batch = createMessageBatch([message]);
    await worker.queue(batch, env, createExecutionContext());
    await worker.scheduled(
      { scheduledTime: Date.now(), cron: "* * * * *" } as ScheduledEvent,
      env,
    );
    expect(batch.messages[0]?.ack).toHaveBeenCalledOnce();
    expect(generatePatientDataExport).toHaveBeenCalledOnce();
    expect(context.queues.campaignExport.drain()).toEqual([]);
    expect(
      (
        await context.db.query.campaignExportJobs.findFirst({
          where: eq(campaignExportJobs.id, jobId),
        })
      )?.status,
    ).toBe("completed");
  });
});
