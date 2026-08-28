import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  patientContextSnapshots,
  patientProfiles,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { runRunAllSnapshotBackfill } from "~/lib/services/run-all-snapshot-backfill.server";
import { createTestContext } from "./utils/test-env";

describe("run-all snapshot backfill", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("reports without writes, upgrades once, and records stable provenance", async () => {
    const now = new Date("2026-08-28T00:00:00.000Z");
    const adminId = randomUUID();
    const patientId = randomUUID();
    await context.db.insert(user).values([
      {
        id: adminId,
        name: "Snapshot Backfill Admin",
        email: `${adminId}@example.com`,
        emailVerified: true,
        role: "admin",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: patientId,
        name: "Legacy Snapshot Patient",
        email: `${patientId}@example.com`,
        emailVerified: true,
        role: "patient",
        preferredLanguage: "en",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Breast cancer",
      createdAt: now,
      updatedAt: now,
    });
    const snapshot = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });
    if (!snapshot) throw new Error("Expected patient snapshot");
    await context.db
      .update(patientContextSnapshots)
      .set({ schemaVersion: 1 })
      .where(eq(patientContextSnapshots.id, snapshot.id));

    const dryRun = await runRunAllSnapshotBackfill(context.db, {
      write: false,
      limit: 100,
    });
    expect(dryRun).toMatchObject({
      mode: "dry-run",
      candidateCount: 1,
      candidateIds: [snapshot.id],
      upgradedCount: 0,
    });
    expect(
      await context.db.query.patientContextSnapshots.findFirst({
        where: eq(patientContextSnapshots.id, snapshot.id),
      }),
    ).toMatchObject({ schemaVersion: 1 });
    await expect(
      context.db.select().from(supportAuditEntries),
    ).resolves.toEqual([]);

    const applied = await runRunAllSnapshotBackfill(context.db, {
      write: true,
      adminUserId: adminId,
      limit: 100,
      now,
    });
    expect(applied).toMatchObject({
      mode: "write",
      candidateCount: 1,
      upgradedCount: 1,
      resolvedCount: 1,
      ambiguousCount: 0,
      missingCount: 0,
    });
    expect(
      await context.db.query.patientContextSnapshots.findFirst({
        where: eq(patientContextSnapshots.id, snapshot.id),
      }),
    ).toMatchObject({ schemaVersion: 2 });
    expect(await context.db.select().from(supportAuditEntries)).toMatchObject([
      {
        id: `run-all-snapshot-backfill:v2:${snapshot.id}`,
        actorId: adminId,
        patientId,
        resourceType: "patient_snapshot",
        resourceId: snapshot.id,
        action: "backfilled_run_all_snapshot_v2",
      },
    ]);

    const repeated = await runRunAllSnapshotBackfill(context.db, {
      write: true,
      adminUserId: adminId,
      limit: 100,
      now,
    });
    expect(repeated).toMatchObject({ candidateCount: 0, upgradedCount: 0 });
    await expect(
      context.db.select().from(supportAuditEntries),
    ).resolves.toHaveLength(1);
  });
});
