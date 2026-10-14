import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { aiTasks, llmJobs, user } from "~/lib/database/schema";
import { extractClinicalSummaryFromSnapshotMetadata } from "~/lib/services/clinical-summary.server";
import { requestClinicalSummary } from "~/lib/services/clinical-summary-request.server";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  await context.db.insert(user).values({
    id: "patient",
    email: "summary@example.test",
    name: "Summary",
    role: "patient",
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  Object.assign(context.env, {
    LLM_JOB_RUNTIME_V2_AI: "true",
    AI_QUEUE: { send: vi.fn() },
  });
});
afterEach(() => {
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});

it("creates a new regeneration attempt and preserves the terminal attempt", async () => {
  const input = {
    env: context.env,
    patientId: "patient",
    snapshot: { id: "snapshot", inputHash: "hash" },
    language: "en",
  };
  const first = await requestClinicalSummary(input);
  await context.db
    .update(aiTasks)
    .set({ status: "completed" })
    .where(eq(aiTasks.id, first.taskId));
  await context.db
    .update(llmJobs)
    .set({ status: "completed", terminalOutcome: '{"status":"completed"}' })
    .where(eq(llmJobs.id, first.taskId));
  const second = await requestClinicalSummary({
    ...input,
    forceRegenerate: true,
  });
  expect(second.taskId).not.toBe(first.taskId);
  expect(
    await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, first.taskId),
    }),
  ).toMatchObject({
    status: "completed",
    terminalOutcome: '{"status":"completed"}',
  });
  expect(
    await requestClinicalSummary({ ...input, forceRegenerate: true }),
  ).toMatchObject({ taskId: second.taskId });
  expect(
    await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, second.taskId),
    }),
  ).toMatchObject({ status: "queued", terminalOutcome: null });
});

it("isolates language request identities and summary cache variants", async () => {
  const input = {
    env: context.env,
    patientId: "patient",
    snapshot: { id: "snapshot", inputHash: "hash" },
  };
  const english = await requestClinicalSummary({ ...input, language: "en" });
  const spanish = await requestClinicalSummary({ ...input, language: "es" });
  expect(spanish.taskId).not.toBe(english.taskId);
  const variant = {
    contextHash: "hash",
    promptVersion: 2,
    generatedAt: new Date().toISOString(),
  };
  const metadata = JSON.stringify({
    clinicalSummaries: {
      en: { ...variant, language: "en", text: "English" },
      es: { ...variant, language: "es", text: "Español" },
    },
  });
  const read = (language: string, snapshotMetadata = metadata) =>
    extractClinicalSummaryFromSnapshotMetadata({
      snapshotMetadata,
      snapshotHash: "hash",
      promptVersion: 2,
      language,
    });
  expect(read("es")?.text).toBe("Español");
  expect(read("en")?.text).toBe("English");
  expect(read("fr")).toBeNull();
  expect(
    read(
      "en",
      JSON.stringify({
        clinicalSummary: { ...variant, text: "Unknown language" },
      }),
    ),
  ).toBeNull();
});

it("keeps a failed summary terminal during loader polling until explicit retry", async () => {
  const input = {
    env: context.env,
    patientId: "patient",
    snapshot: { id: "snapshot", inputHash: "hash" },
    language: "en",
  };
  const first = await requestClinicalSummary(input);
  await context.db
    .update(aiTasks)
    .set({ status: "failed" })
    .where(eq(aiTasks.id, first.taskId));
  await context.db
    .update(llmJobs)
    .set({
      status: "failed",
      terminalOutcome: '{"status":"failed","code":"provider_error"}',
    })
    .where(eq(llmJobs.id, first.taskId));
  expect(await requestClinicalSummary(input)).toMatchObject({
    taskId: first.taskId,
    status: "failed",
  });
  expect(await context.db.select().from(llmJobs)).toHaveLength(1);
  const retried = await requestClinicalSummary({
    ...input,
    forceRegenerate: true,
  });
  expect(retried.taskId).not.toBe(first.taskId);
  expect(
    await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, first.taskId),
    }),
  ).toMatchObject({
    status: "failed",
    terminalOutcome: '{"status":"failed","code":"provider_error"}',
  });
});
