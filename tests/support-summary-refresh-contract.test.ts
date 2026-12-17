import aiWorker from "@workers/ai";
import { GeminiAdapter } from "@workers/ai/adapters/gemini";
import { clinicalSummaryGenerationKey } from "@workers/lib/genai/text-generation-contract";
import { EncryptedLlmCache } from "@workers/shared/llm-cache";
import { eq } from "drizzle-orm";
import { RouterContextProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  aiTasks,
  llmCacheEntries,
  llmJobs,
  patientContextSnapshots,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import {
  buildClinicalSummaryIdempotencyKey,
  CLINICAL_SUMMARY_PROMPT_VERSION,
} from "~/lib/services/clinical-summary.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { action as adminAction } from "~/routes/admin/patients.$patientId";
import { loader } from "~/routes/dashboard/support.patients.$patientId/summary";
import { createTestContext } from "./utils/test-env";

// Keep the real snapshot, job, cache and publication paths.
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({ user: { id: "admin", role: "admin" } }),
  ensureFreshSession: async () => ({ user: { id: "admin", role: "admin" } }),
}));
let context: Awaited<ReturnType<typeof createTestContext>>;
const send = vi.fn();
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  send.mockReset().mockResolvedValue(undefined);
  Object.assign(context.env, {
    LLM_JOB_RUNTIME_V2_AI: "true",
    AI_QUEUE: { send },
  });
  vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
  for (const id of ["patient-fixture", "admin"]) {
    await context.db.insert(user).values({
      id,
      role: id === "admin" ? "admin" : "patient",
      name: id,
      email: `${id}@example.test`,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
  await context.db.insert(patientProfiles).values({
    patientId: "patient-fixture",
    dateOfBirth: "1980-01-01",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  context.dispose();
});
async function read(language = "en") {
  const result = await loader({
    request: new Request("https://example.test/support", {
      headers: { "accept-language": language },
    }),
    params: { patientId: "patient-fixture" },
    url: new URL("https://example.test/support"),
    pattern: "/support",
    context: new RouterContextProvider(),
  });
  return result.data.clinicalSummary;
}
async function readTask(language = "en") {
  const { task } = await read(language);
  if (!task) throw new Error("Expected a summary task");
  return task;
}
async function tick(delay = 90_000) {
  await aiWorker.scheduled(
    {
      cron: "* * * * *",
      scheduledTime: Date.now() + delay,
    } as ScheduledEvent,
    context.env,
    { waitUntil: vi.fn() } as unknown as ExecutionContext,
  );
}
it("creates one owner per snapshot and language and reuses processing work", async () => {
  const first = await readTask();
  expect(first.status).toBe("queued");
  expect((await read()).task).toEqual(first);
  expect(send).toHaveBeenCalledTimes(1);
  await context.db
    .update(aiTasks)
    .set({ status: "processing" })
    .where(eq(aiTasks.id, first.taskId));
  expect((await read()).task).toMatchObject({
    taskId: first.taskId,
    status: "processing",
  });
  expect(send).toHaveBeenCalledTimes(1);
  expect((await read("es")).task?.taskId).not.toBe(first.taskId);
  await context.db
    .update(patientProfiles)
    .set({ dateOfBirth: "1981-02-02" })
    .where(eq(patientProfiles.patientId, "patient-fixture"));
  const next = await readTask();
  expect(next.taskId).not.toBe(first.taskId);
  expect(await context.db.select().from(patientContextSnapshots)).toHaveLength(
    2,
  );
  expect(await context.db.select().from(llmJobs)).toHaveLength(3);
});
it("repairs an active owner without reopening a completed canonical attempt or creating repeated attempts", async () => {
  const { taskId } = await readTask();
  const terminalOutcome = JSON.stringify({ status: "completed" });
  await context.db
    .update(llmJobs)
    .set({ status: "completed", terminalOutcome })
    .where(eq(llmJobs.id, taskId));
  for (let i = 0; i < 2; i++)
    expect((await read()).task).toMatchObject({ taskId, status: "failed" });
  const [canonical] = await context.db.select().from(llmJobs);
  expect(canonical).toMatchObject({
    id: taskId,
    status: "completed",
    terminalOutcome,
  });
  expect(await context.db.select().from(aiTasks)).toHaveLength(1);
  expect(send).toHaveBeenCalledTimes(1);
});
it("reads cached metadata without dispatch or changing the snapshot identity", async () => {
  const { taskId } = await readTask();
  const [snapshot] = await context.db.select().from(patientContextSnapshots);
  if (!snapshot) throw new Error("Expected a snapshot");
  const metadata = JSON.stringify({
    ...JSON.parse(snapshot.metadata ?? "{}"),
    clinicalSummaries: {
      en: {
        language: "en",
        text: "Synthetic result",
        contextHash: snapshot.inputHash,
        promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
        generationKey: clinicalSummaryGenerationKey(context.env),
        generatedAt: new Date().toISOString(),
      },
    },
  });
  await context.db
    .update(patientContextSnapshots)
    .set({ metadata })
    .where(eq(patientContextSnapshots.id, snapshot.id));
  await context.db
    .update(aiTasks)
    .set({ status: "completed" })
    .where(eq(aiTasks.id, taskId));
  expect(await read()).toMatchObject({ text: "Synthetic result", task: null });
  expect(await context.db.select().from(patientContextSnapshots)).toEqual([
    { ...snapshot, metadata },
  ]);
  expect(send).toHaveBeenCalledTimes(1);
});
it.each(["loader", "schedule"])(
  "recovers a v2 pending dispatch for the same attempt via %s",
  async (path) => {
    send.mockRejectedValueOnce(new Error("synthetic transport failure"));
    const { taskId, dispatchPending } = await readTask();
    expect(dispatchPending).toBe(true);
    expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
      id: taskId,
      queueEnqueuedAt: null,
    });
    if (path === "loader")
      expect((await read()).task).toMatchObject({
        taskId,
        dispatchPending: false,
      });
    else await tick();
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1]?.[0]).toMatchObject({ jobId: taskId });
    expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
      id: taskId,
      queueEnqueuedAt: expect.any(Date),
      dispatchAttempts: 2,
    });
  },
);

async function deliver(body: unknown) {
  const ack = vi.fn();
  await aiWorker.queue(
    {
      queue: "ai",
      messages: [
        {
          id: "fixture",
          attempts: 1,
          timestamp: new Date(),
          body,
          ack,
          retry: vi.fn(),
        },
      ],
      ackAll: vi.fn(),
      retryAll: vi.fn(),
    } as unknown as MessageBatch,
    context.env,
    {
      waitUntil: vi.fn(),
      passThroughOnException: vi.fn(),
    } as unknown as ExecutionContext,
  );
  expect(ack).toHaveBeenCalledOnce();
}
it("regenerates a warm summary once from the admin action and refreshes the same cache entry", async () => {
  const response = (text: string) =>
    Response.json({
      candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }],
    });
  const provider = vi
    .spyOn(globalThis, "fetch")
    .mockRejectedValue(new Error("Unexpected provider request"))
    .mockResolvedValueOnce(response("First summary"))
    .mockResolvedValueOnce(response("Fresh summary"));
  const cacheReads = vi.spyOn(EncryptedLlmCache.prototype, "read");
  await readTask();
  await deliver(send.mock.calls[0]?.[0]);
  expect((await read()).text).toBe("First summary");
  const key = cacheReads.mock.calls[0];
  if (!key) throw new Error("Expected a summary cache lookup");
  const cache = await EncryptedLlmCache.fromEnv(context.env);
  expect((await cache.read(...key))?.response).toBe("First summary");

  const patientId = "patient-fixture";
  const url = new URL(`https://example.test/admin/patients/${patientId}`);
  const submitted = await adminAction({
    request: new Request(url, {
      method: "POST",
      headers: { "accept-language": "en" },
      body: new URLSearchParams({
        intent: "admin:patient:clinical-summary:regenerate",
        patientId,
      }),
    }),
    params: { patientId },
    context: new RouterContextProvider(),
    pattern: "/admin/patients/:patientId",
    url,
  });
  expect(submitted.data).toMatchObject({ status: "success" });
  const regeneration = send.mock.calls[1]?.[0];
  await deliver(regeneration);
  await deliver(regeneration);
  expect(provider).toHaveBeenCalledTimes(2);
  expect(await read()).toMatchObject({ text: "Fresh summary", task: null });
  expect((await cache.read(...key))?.response).toBe("Fresh summary");
  expect(send).toHaveBeenCalledTimes(2);
});
it("publishes neither snapshot metadata nor cache when Lao receives English text", async () => {
  const provider = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      candidates: [
        {
          finishReason: "STOP",
          content: {
            parts: [
              { text: "The care team reviewed the current medical records." },
            ],
          },
        },
      ],
    }),
  );
  const { taskId } = await readTask("lo");
  await deliver(send.mock.calls[0]?.[0]);
  expect(provider).toHaveBeenCalledOnce();
  expect(await read("lo")).toMatchObject({
    text: null,
    task: { taskId, status: "failed" },
  });
  expect(await context.db.select().from(llmCacheEntries)).toHaveLength(0);
  const [snapshot] = await context.db.select().from(patientContextSnapshots);
  expect(
    JSON.parse(snapshot?.metadata ?? "{}").clinicalSummaries?.lo,
  ).toBeUndefined();
});

it.each([
  ["false", "false"],
  ["false", "true"],
  ["true", "false"],
  ["true", "true"],
])(
  "recovers and completes new work without a browser (producer %s, worker %s)",
  async (producer, worker) => {
    Object.assign(context.env, { LLM_JOB_RUNTIME_V2_AI: producer });
    send.mockRejectedValueOnce(new Error("transport unavailable"));
    const { taskId, dispatchPending } = await readTask("es");
    expect(dispatchPending).toBe(true);
    Object.assign(context.env, { LLM_JOB_RUNTIME_V2_AI: worker });
    await tick(6 * 60_000);
    expect(send).toHaveBeenCalledTimes(2);
    const body = send.mock.calls[1]?.[0];
    expect(body).toMatchObject({
      jobId: taskId,
      worker: "ai",
      jobType: "admin_clinical_summary",
    });
    const provider = vi
      .spyOn(GeminiAdapter.prototype, "generateText")
      .mockResolvedValue({
        text: "Synthetic result",
        model: "fixture",
        cached: false,
        provider: "google",
        cacheKey: "fixture",
        metadata: {},
      });
    await deliver(body);
    await deliver(body);
    expect(provider).toHaveBeenCalledTimes(1);
    expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
      id: taskId,
      status: "completed",
      dispatchAttempts: 2,
    });
    expect(await read("es")).toMatchObject({
      text: "Synthetic result",
      task: null,
    });
  },
);
it.each(["false", "true"])(
  "recovers a retained owner-only queued task in its original request language (flag %s)",
  async (flag) => {
    const patientId = "patient-fixture";
    const snapshot = await ensureLatestSnapshot(context.db, patientId);
    if (!snapshot) throw new Error("Expected snapshot");
    const id = "historical-task";
    const payload = {
      runtimeV2: false,
      snapshotId: snapshot.id,
      snapshotHash: snapshot.inputHash,
      promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
      generationKey: clinicalSummaryGenerationKey(context.env),
      language: "es",
    };
    const now = new Date();
    await context.db.insert(aiTasks).values({
      id,
      taskType: "admin_clinical_summary",
      patientId,
      priority: "interactive",
      status: "queued",
      idempotencyKey: buildClinicalSummaryIdempotencyKey({
        patientId,
        snapshotHash: snapshot.inputHash,
        promptVersion: CLINICAL_SUMMARY_PROMPT_VERSION,
        generationKey: clinicalSummaryGenerationKey(context.env),
        language: "es",
      }),
      payload: JSON.stringify(payload),
      traceId: crypto.randomUUID(),
      queuedAt: now,
      updatedAt: now,
    });
    Object.assign(context.env, { LLM_JOB_RUNTIME_V2_AI: flag });
    expect(await readTask("es")).toMatchObject({
      taskId: id,
      status: "queued",
    });
    expect(send).not.toHaveBeenCalled();
    await tick(6 * 60_000);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      taskId: id,
      language: "es",
    });
    expect(await context.db.select().from(llmJobs)).toHaveLength(0);
  },
);
