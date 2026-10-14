import aiWorker from "@workers/ai";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import {
  aiTaskOutputs,
  aiTasks,
  llmJobs,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

const provider = vi.hoisted(() => vi.fn());
vi.mock("@workers/ai/adapters/gemini", () => ({
  GeminiAdapter: class {
    generateText = provider;
  },
}));
it.each(["complete", "throw"])(
  "ignores a stale AI %s after another worker acquires its claim",
  async (outcome) => {
    const context = await createTestContext({ seed: false });
    try {
      const now = new Date();
      const patientId = "patient-fixture";
      const id = "summary-fixture";
      await context.db.insert(user).values({
        id: patientId,
        email: "stale@example.test",
        name: "Fixture",
        role: "patient",
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(patientContextSnapshots).values({
        id: "snapshot-fixture",
        patientId,
        inputHash: "snapshot-hash",
        snapshotLevel: "full",
        documentCount: 0,
        summary: "Source summary",
        metadata: '{"clinicalSummaries":{"es":{"text":"Español"}}}',
        generatedAt: now,
        lastAccessedAt: now,
        createdAt: now,
      });
      await context.db.insert(aiTasks).values({
        id,
        patientId,
        taskType: "admin_clinical_summary",
        status: "queued",
        queuedAt: now,
        updatedAt: now,
      });
      await context.db.insert(llmJobs).values({
        id,
        patientId,
        worker: "ai",
        jobType: "admin_clinical_summary",
        status: "queued",
        payload: JSON.stringify({
          documentIds: [],
          language: "en",
          payload: {
            snapshotId: "snapshot-fixture",
            snapshotHash: "snapshot-hash",
            promptVersion: 2,
          },
        }),
        availableAt: now,
        queuedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      provider.mockImplementationOnce(async () => {
        await context.db
          .update(llmJobs)
          .set({ attempt: 2, traceId: "winning-claim", status: "processing" })
          .where(eq(llmJobs.id, id));
        await context.db
          .update(aiTasks)
          .set({ status: "processing", attempts: 2, traceId: "winning-claim" })
          .where(eq(aiTasks.id, id));
        await context.db.insert(aiTaskOutputs).values({
          taskId: id,
          artifactType: "clinical_summary",
          artifactKey: "snapshot-fixture",
          result: "winning output",
          createdAt: now,
          updatedAt: now,
        });
        if (outcome === "throw") throw new Error("old generation failed");
        return {
          text: "stale output",
          cached: false,
          model: "fixture",
          metadata: {},
          cacheKey: "fixture",
        };
      });
      const body = createLlmJobQueueMessage({
        jobId: id,
        worker: "ai",
        jobType: "admin_clinical_summary",
        phase: "default",
        attempt: 0,
        dispatchGeneration: 1,
      });
      await aiWorker.queue(
        {
          queue: "ai",
          messages: [
            {
              id: "delivery",
              timestamp: now,
              attempts: 1,
              body,
              ack: vi.fn(),
              retry: vi.fn(),
            },
          ],
          ackAll: vi.fn(),
          retryAll: vi.fn(),
        } as unknown as MessageBatch,
        { ...context.env, LLM_JOB_RUNTIME_V2_AI: "true" },
        {
          waitUntil: vi.fn(),
          passThroughOnException: vi.fn(),
        } as unknown as ExecutionContext,
      );
      expect(provider).toHaveBeenCalled();
      expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
        status: "processing",
        attempt: 2,
        traceId: "winning-claim",
        terminalOutcome: null,
      });
      expect(await context.db.query.aiTasks.findFirst()).toMatchObject({
        status: "processing",
        attempts: 2,
      });
      expect(await context.db.query.aiTaskOutputs.findFirst()).toMatchObject({
        result: "winning output",
      });
      expect(
        (await context.db.query.patientContextSnapshots.findFirst())?.metadata,
      ).toBe('{"clinicalSummaries":{"es":{"text":"Español"}}}');
    } finally {
      context.dispose();
      provider.mockReset();
    }
  },
);
