import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  caseRefreshes,
  caseRefreshItems,
  patientContextSnapshots,
  patientResolutionCommands,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { claimResolutionCommand } from "~/lib/services/patient-action-commands.server";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const now = new Date("2026-10-08T18:00:00Z");
beforeAll(async () => {
  context = await createTestContext({ seed: false });
  (
    globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
  ).__CLOUDFLARE_ENV__ = context.env;
  await context.db.insert(user).values({
    id: "patient",
    name: "Fixture",
    email: "quota@example.invalid",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseSets).values({
    id: "release",
    gitSha: "fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0073",
    manifestDigest: "fixture",
    status: "prepared",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(patientContextSnapshots).values({
    id: "snapshot",
    patientId: "patient",
    snapshotLevel: "patient",
    inputHash: "fixture",
    documentCount: 0,
    summary: "fixture",
    generatedAt: now,
    lastAccessedAt: now,
    createdAt: now,
  });
  await context.db.insert(caseRefreshes).values({
    id: "refresh",
    patientId: "patient",
    actorKind: "user",
    actorId: "patient",
    billingOwnerId: "patient",
    trigger: "user_request",
    idempotencyKey: "quota",
    snapshotId: "snapshot",
    releaseSetId: "release",
    policyVersion: "fixture",
    status: "failed",
    createdAt: now,
    updatedAt: now,
  });
});
afterAll(() => {
  delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
    .__CLOUDFLARE_ENV__;
  context.dispose();
});
async function item(id: string) {
  // Distinct refresh parents avoid the unique family/sequence constraint.
  await context.db.insert(caseRefreshes).values({
    id,
    patientId: "patient",
    actorKind: "user",
    actorId: "patient",
    billingOwnerId: "patient",
    trigger: "user_request",
    idempotencyKey: id,
    snapshotId: "snapshot",
    releaseSetId: "release",
    policyVersion: "fixture",
    status: "failed",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(caseRefreshItems).values({
    id,
    refreshId: id,
    sequence: 0,
    workType: "second_opinion",
    status: "failed",
    admissionWeight: 1,
    revision: 1,
    createdAt: now,
    updatedAt: now,
  });
}
function command(id: string, revision: number, key = `${id}:${revision}`) {
  return {
    patientId: "patient",
    actorId: "patient",
    issueId: `failure:${id}`,
    reviewerAuthority: "patient-confirmed",
    sourceRevision: revision,
    sourceFingerprint: "fixture",
    idempotencyKey: key,
    commandKind: "retry" as const,
    decision: "retry",
    evidenceReferences: "[]",
  };
}
it("deduplicates concurrent requests, applies cooldown/provider hints, and enforces three per rolling day", async () => {
  await item("cooldown");
  const first = await Promise.all([
    claimResolutionCommand(command("cooldown", 1), now),
    claimResolutionCommand(command("cooldown", 1), now),
  ]);
  expect(first[0]?.id).toBe(first[1]?.id);
  expect(
    await context.db.select().from(patientResolutionCommands),
  ).toHaveLength(1);
  await context.db
    .update(caseRefreshItems)
    .set({ revision: 2 })
    .where(eq(caseRefreshItems.id, "cooldown"));
  await expect(
    claimResolutionCommand(
      command("cooldown", 2),
      new Date(now.getTime() + 60000),
    ),
  ).rejects.toMatchObject({ status: 429 });
  await expect(
    claimResolutionCommand(
      command("cooldown", 2),
      new Date(now.getTime() + 360000),
      new Date(now.getTime() + 600000),
    ),
  ).rejects.toMatchObject({ status: 429 });
  await claimResolutionCommand(
    command("cooldown", 2),
    new Date(now.getTime() + 600000),
  );
  await context.db
    .update(caseRefreshItems)
    .set({ revision: 3 })
    .where(eq(caseRefreshItems.id, "cooldown"));
  await claimResolutionCommand(
    command("cooldown", 3),
    new Date(now.getTime() + 900000),
  );
  await context.db
    .update(caseRefreshItems)
    .set({ revision: 4 })
    .where(eq(caseRefreshItems.id, "cooldown"));
  const rejected = await claimResolutionCommand(
    command("cooldown", 4),
    new Date(now.getTime() + 1200000),
  ).catch((error) => error as Response);
  expect(rejected).toBeInstanceOf(Response);
  if (!(rejected instanceof Response)) throw new Error("limit_not_enforced");
  expect(rejected.status).toBe(429);
  expect(Number(rejected.headers.get("Retry-After"))).toBe(85200);
  await claimResolutionCommand(
    command("cooldown", 4),
    new Date(now.getTime() + 86400000),
  );
});
it("limits the patient to ten replacements across independent issues and rejects idempotency reuse", async () => {
  const later = new Date(now.getTime() + 172800000);
  for (let index = 0; index < 11; index++) await item(`shared:${index}`);
  const commands = Array.from({ length: 11 }, (_, index) =>
    command(`shared:${index}`, 1),
  );
  const outcomes = await Promise.allSettled(
    commands.map((input) => claimResolutionCommand(input, later)),
  );
  expect(
    outcomes.filter((result) => result.status === "fulfilled"),
  ).toHaveLength(10);
  expect(
    outcomes.filter((result) => result.status === "rejected"),
  ).toMatchObject([{ reason: { status: 429 } }]);
  // Hashing can finish out of order. Only a committed key can conflict.
  const winner = commands.find(
    (_, index) => outcomes[index]?.status === "fulfilled",
  );
  if (!winner) throw new Error("Expected a committed request");
  await expect(
    claimResolutionCommand({ ...winner, decision: "different" }, later),
  ).rejects.toMatchObject({ status: 409 });
});
