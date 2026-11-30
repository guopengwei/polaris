import { eq } from "drizzle-orm";
import { RouterContextProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { aiTasks, patientProfiles, user } from "~/lib/database/schema";
import { loader as status } from "~/routes/api/poll.support-summary";
import { loader as summary } from "~/routes/dashboard/support.patients.$patientId/summary";
import { createTestContext } from "./utils/test-env";

const actor = vi.hoisted(() => ({ id: "fixture-admin", role: "admin" }));
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({ user: actor }),
}));
let context: Awaited<ReturnType<typeof createTestContext>>;
const patientId = "fixture-patient";
function args(raw: string) {
  const url = new URL(raw, "https://fixture.test");
  return {
    request: new Request(url),
    url,
    params: { patientId },
    pattern: "/",
    context: new RouterContextProvider(),
  };
}
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  actor.id = "fixture-admin";
  actor.role = "admin";
  vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
  for (const [id, role] of [
    [patientId, "patient"],
    ["fixture-admin", "admin"],
    ["unlinked", "caregiver_support"],
  ] as const) {
    await context.db.insert(user).values({
      id,
      role,
      name: id,
      email: `${id}@example.test`,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
  await context.db.insert(patientProfiles).values({
    patientId,
    dateOfBirth: "1980-01-01",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  context.dispose();
});
it("checks persisted state without writing or dispatching, then detects a worker transition and changed snapshot", async () => {
  const loaded = (await summary(args("/support?lang=en"))).data;
  const task = loaded.clinicalSummary.task;
  if (!task) throw new Error("Expected a queued task");
  const queue = context.queues.ai.drain();
  expect(queue).toHaveLength(1);
  const current = async () =>
    await (await status(args(loaded.observation.url))).json();
  const writes = () =>
    context.env.DB.prepare("select total_changes() AS n").first<number>("n");
  const before = await writes();
  expect(typeof before).toBe("number");
  expect(await current()).toEqual({ signature: loaded.observation.signature });
  expect(await current()).toEqual({ signature: loaded.observation.signature });
  expect(await writes()).toEqual(before);
  expect(context.queues.ai.drain()).toHaveLength(0);
  await context.db
    .update(aiTasks)
    .set({ status: "processing" })
    .where(eq(aiTasks.id, task.taskId));
  expect(await current()).not.toEqual({
    signature: loaded.observation.signature,
  });
  await context.db
    .update(patientProfiles)
    .set({ dateOfBirth: "1985-01-01" })
    .where(eq(patientProfiles.patientId, patientId));
  expect(await current()).toEqual({ signature: "snapshot-dirty" });
  const next = (await summary(args("/support?lang=en"))).data;
  expect(next.clinicalSummary.task?.taskId).not.toBe(task.taskId);
  expect(await current()).toEqual({ signature: next.observation.signature });
  expect(
    await (await status(args("/?patientId=" + patientId + "&lang=es"))).json(),
  ).not.toEqual({ signature: next.observation.signature });
});
it("preserves the support actor and patient authorization boundary", async () => {
  actor.id = "unlinked";
  actor.role = "caregiver_support";
  await expect(status(args("/?patientId=" + patientId))).rejects.toMatchObject({
    status: 404,
  });
  actor.id = patientId;
  actor.role = "patient";
  await expect(status(args("/?patientId=" + patientId))).rejects.toMatchObject({
    status: 404,
  });
  await expect(status(args("/"))).rejects.toMatchObject({ status: 400 });
});
