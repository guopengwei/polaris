import { getWorkerDb } from "@workers/shared/database";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it } from "vitest";
import { aiTaskOutputs, aiTasks, llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  const now = new Date();
  await context.db.insert(user).values({
    id: "patient",
    name: "Fixture",
    email: "fence@example.test",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(aiTasks).values({
    id: "job",
    patientId: "patient",
    taskType: "summary",
    status: "processing",
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(llmJobs).values({
    id: "job",
    worker: "ai",
    jobType: "summary",
    patientId: "patient",
    status: "processing",
    attempt: 1,
    traceId: "first",
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
});
afterEach(() => context.dispose());
it("fences inserts, upserts, updates and deletes in SQL after ownership changes", async () => {
  const stale = getWorkerDb(context.env, {
    jobId: "job",
    attempt: 1,
    traceId: "first",
  });
  const output = {
    taskId: "job",
    artifactType: "summary",
    artifactKey: "artifact",
    result: "first",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  await stale
    .insert(aiTaskOutputs)
    .values(output)
    .onConflictDoUpdate({
      target: aiTaskOutputs.taskId,
      set: { result: "first" },
    });
  expect(await context.db.query.aiTaskOutputs.findFirst()).toMatchObject({
    result: "first",
  });
  await context.db
    .update(llmJobs)
    .set({ attempt: 2, traceId: "second" })
    .where(eq(llmJobs.id, "job"));
  await stale
    .insert(aiTaskOutputs)
    .values({ ...output, result: "late" })
    .onConflictDoUpdate({
      target: aiTaskOutputs.taskId,
      set: { result: "late" },
    });
  await stale
    .update(aiTasks)
    .set({ status: "failed" })
    .where(and(eq(aiTasks.id, "job"), eq(aiTasks.status, "processing")));
  await stale.delete(aiTaskOutputs).where(eq(aiTaskOutputs.taskId, "job"));
  expect(await context.db.query.aiTaskOutputs.findFirst()).toMatchObject({
    result: "first",
  });
  expect(await context.db.query.aiTasks.findFirst()).toMatchObject({
    status: "processing",
  });
  await context.db.delete(aiTaskOutputs);
  await stale.insert(aiTaskOutputs).values(output);
  expect(await context.db.select().from(aiTaskOutputs)).toHaveLength(0);
  const current = getWorkerDb(context.env, {
    jobId: "job",
    attempt: 2,
    traceId: "second",
  });
  await current.insert(aiTaskOutputs).values({ ...output, result: "second" });
  expect(await context.db.query.aiTaskOutputs.findFirst()).toMatchObject({
    result: "second",
  });
});
