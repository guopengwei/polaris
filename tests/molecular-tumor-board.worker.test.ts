import { randomUUID } from "node:crypto";
import molecularTumorBoardWorker from "@workers/molecular-tumor-board";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { MolecularTumorBoardQueueMessage } from "~/../workers/molecular-tumor-board/types";
import {
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  molecularTumorBoardReports,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

type WorkerModule =
  typeof import("~/lib/services/molecular-tumor-board.server");

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const execution: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // noop in tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return execution;
}

function createMessageBatch(
  body: MolecularTumorBoardQueueMessage,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<MolecularTumorBoardQueueMessage> {
  return {
    queue: "test-queue",
    messages: [
      {
        id: randomUUID(),
        timestamp: new Date(),
        attempts: options.attempts,
        body,
        ack: options.ack,
        retry: options.retry,
      },
    ],
    ackAll() {},
    retryAll() {},
  } as MessageBatch<MolecularTumorBoardQueueMessage>;
}

describe("molecular tumor board worker", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let startMolecularTumorBoardTask: WorkerModule["startMolecularTumorBoardTask"];

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = (await import(
      "~/lib/services/molecular-tumor-board.server"
    )) as WorkerModule;
    startMolecularTumorBoardTask = module.startMolecularTumorBoardTask;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(molecularTumorBoardReports).run();
    await db.delete(aiTasks).run();
    await db.delete(documentInsights).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
    context.queues.molecularTumorBoard.drain();
    context.metrics.drain();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function seedPatient() {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Tumor Board Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return patientId;
  }

  async function seedDocuments(patientId: string) {
    const now = new Date();

    const pathologyId = randomUUID();
    await context.db.insert(documents).values({
      id: pathologyId,
      patientId,
      title: "Pathology Report",
      documentType: "Pathology",
      status: "ready",
      storageKey: "pathology-key",
      checksum: "checksum-1",
      contentType: "application/pdf",
      sizeBytes: 1024,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const pathologyJobId = randomUUID();
    await context.db.insert(documentProcessingJobs).values({
      id: pathologyJobId,
      documentId: pathologyId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: pathologyJobId,
      documentId: pathologyId,
      patientId,
      extractedText: "Pathology findings: Stage II adenocarcinoma.",
      createdAt: now,
      updatedAt: now,
    });

    const genomicsId = randomUUID();
    await context.db.insert(documents).values({
      id: genomicsId,
      patientId,
      title: "Genomics Report",
      documentType: "Genomics",
      status: "ready",
      storageKey: "genomics-key",
      checksum: "checksum-2",
      contentType: "application/pdf",
      sizeBytes: 1024,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const genomicsJobId = randomUUID();
    await context.db.insert(documentProcessingJobs).values({
      id: genomicsJobId,
      documentId: genomicsId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: genomicsJobId,
      documentId: genomicsId,
      patientId,
      extractedText: "Genomics findings: KRAS mutation detected.",
      createdAt: now,
      updatedAt: now,
    });

    return {
      pathologyReport: {
        documentId: pathologyId,
        title: "Pathology Report",
        documentType: "Pathology",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: "Pathology findings: Stage II adenocarcinoma.",
      },
      genomicsReport: {
        documentId: genomicsId,
        title: "Genomics Report",
        documentType: "Genomics",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: "Genomics findings: KRAS mutation detected.",
      },
    };
  }

  it("retries and clears startedAt/status on Gemini 429", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    expect(started.status).toBe("queued");
    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    vi.spyOn(fetchHost, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            message: "Over quota",
            code: 429,
            status: "RESOURCE_EXHAUSTED",
          },
        }),
        { status: 429, headers: { "content-type": "application/json" } },
      ),
    );

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      {
        attempts: 1,
        ack,
        retry,
      },
    );

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(retry).toHaveBeenCalledWith({ delaySeconds: 60 });
    expect(ack).not.toHaveBeenCalled();

    const [task] = await context.db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.id, started.taskId))
      .limit(1);
    expect(task?.status).toBe("queued");
    expect(task?.startedAt).toBeNull();

    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, started.taskId))
      .limit(1);
    expect(report?.status).toBe("queued");
    expect(report?.startedAt).toBeNull();
  });

  it("completes successfully after a retry", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    expect(started.status).toBe("queued");
    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    vi.spyOn(fetchHost, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              message: "Over quota",
              code: 429,
              status: "RESOURCE_EXHAUSTED",
            },
          }),
          { status: 429, headers: { "content-type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: "# Mock Molecular Tumor Board Report\n\nAll good.",
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

    const firstAck = vi.fn();
    const firstRetry = vi.fn();
    const firstBatch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      {
        attempts: 1,
        ack: firstAck,
        retry: firstRetry,
      },
    );

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(firstBatch, context.env, execution);
    await execution.flush();

    expect(firstRetry).toHaveBeenCalledWith({ delaySeconds: 60 });
    expect(firstAck).not.toHaveBeenCalled();

    const secondAck = vi.fn();
    const secondRetry = vi.fn();
    const secondBatch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      {
        attempts: 2,
        ack: secondAck,
        retry: secondRetry,
      },
    );

    const execution2 = createExecutionContext();
    await molecularTumorBoardWorker.queue(secondBatch, context.env, execution2);
    await execution2.flush();

    expect(secondRetry).not.toHaveBeenCalled();
    expect(secondAck).toHaveBeenCalled();

    const [task] = await context.db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.id, started.taskId))
      .limit(1);
    expect(task?.status).toBe("completed");
    expect(task?.startedAt).not.toBeNull();
    expect(task?.completedAt).not.toBeNull();

    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, started.taskId))
      .limit(1);
    expect(report?.status).toBe("completed");
    expect(report?.reportMarkdown).toContain(
      "Mock Molecular Tumor Board Report",
    );
  });
});
