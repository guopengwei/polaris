import aiWorker from "@workers/ai";
import { eq } from "drizzle-orm";
import { RouterContextProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  aiTasks,
  llmJobs,
  patientContextSnapshots,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { loader } from "~/routes/dashboard/support.patients.$patientId/summary";
import { createTestContext } from "./utils/test-env";

// Session resolution and the queue transport are the only external boundaries.
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({ user: { id: "admin", role: "admin" } }),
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
        promptVersion: 2,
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
it.each(["false", "true"])(
  "leaves a v1 first-send failure terminal across a browserless schedule (v2 scheduler %s)",
  async (schedulerFlag) => {
    Object.assign(context.env, { LLM_JOB_RUNTIME_V2_AI: "false" });
    send.mockRejectedValueOnce(new Error("synthetic transport failure"));
    await expect(read()).rejects.toThrow("synthetic transport failure");
    Object.assign(context.env, { LLM_JOB_RUNTIME_V2_AI: schedulerFlag });
    await tick(6 * 60_000);
    const [owner] = await context.db.select().from(aiTasks);
    if (!owner) throw new Error("Expected a failed owner");
    expect(owner).toMatchObject({
      status: "failed",
      lastError: "queue_send_failed",
    });
    expect(await context.db.select().from(llmJobs)).toHaveLength(0);
    expect((await read()).task).toMatchObject({
      taskId: owner.id,
      status: "failed",
    });
    expect(send).toHaveBeenCalledTimes(1);
  },
);

it("a legacy scheduler resends a stale v2 owner without acknowledging canonical dispatch", async () => {
  send.mockRejectedValueOnce(new Error("synthetic transport failure"));
  const { taskId } = await readTask();
  Object.assign(context.env, { LLM_JOB_RUNTIME_V2_AI: "false" });
  await tick(6 * 60_000);
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1]?.[0]).toMatchObject({
    taskId,
    taskType: "admin_clinical_summary",
  });
  expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
    id: taskId,
    queueEnqueuedAt: null,
    dispatchAttempts: 1,
  });
});
