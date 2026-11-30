import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  patientProfiles,
  patientSnapshotHeads,
  user,
} from "~/lib/database/schema";
import { SnapshotPublicationConflict } from "~/lib/services/patient-context.server";
import {
  getLatestPatientSnapshot,
  reconcileDirtyPatientSnapshots,
} from "~/lib/services/patient-snapshot-read.server";
import { createTestContext } from "./utils/test-env";

it("leaves a contended head dirty while other patients publish and retries on the next sweep", async () => {
  const context = await createTestContext({ seed: false });
  const { db } = context;
  const contended = randomUUID();
  const healthy = randomUUID();
  const now = new Date();
  try {
    for (const id of [contended, healthy]) {
      await db.insert(user).values({
        id,
        name: "Synthetic patient",
        email: id + "@example.test",
        emailVerified: true,
        role: "patient",
        createdAt: now,
        updatedAt: now,
      });
      await db.insert(patientProfiles).values({
        patientId: id,
        primaryDiagnosis: "Original finding",
        createdAt: now,
        updatedAt: now,
      });
    }
    // Simulate a concurrent source mutation invalidating every attempted publication.
    await db.run(sql`CREATE TEMP TABLE contested (patient_id TEXT)`);
    await db.run(sql`INSERT INTO contested VALUES (${contended})`);
    await db.run(sql`CREATE TEMP TRIGGER conflict BEFORE UPDATE OF snapshot_id ON patient_snapshot_heads
      WHEN NEW.patient_id IN (SELECT patient_id FROM contested)
      BEGIN
        UPDATE patient_profiles SET primary_diagnosis = primary_diagnosis || '+' WHERE patient_id = NEW.patient_id;
        SELECT RAISE(IGNORE);
      END`);
    const head = (patientId: string) =>
      db.query.patientSnapshotHeads.findFirst({
        where: eq(patientSnapshotHeads.patientId, patientId),
      });
    const before = await head(contended);
    expect(before?.dirty).toBe(true);
    await expect(
      getLatestPatientSnapshot(db, contended),
    ).rejects.toBeInstanceOf(SnapshotPublicationConflict);
    const failed = await head(contended);
    expect(failed).toMatchObject({
      snapshotId: null,
      dirty: true,
      revision: (before?.revision ?? 0) + 3,
    });
    await reconcileDirtyPatientSnapshots(db);
    expect(await head(contended)).toMatchObject({
      dirty: true,
      refreshAttemptedAt: expect.any(Date),
    });
    expect(await head(healthy)).toMatchObject({
      dirty: false,
      snapshotId: expect.any(String),
    });
    await db.run(sql`DROP TRIGGER conflict`);
    await reconcileDirtyPatientSnapshots(db);
    const current = await getLatestPatientSnapshot(db, contended);
    expect(current?.summary).toContain("Original finding++++++");
    expect(await head(contended)).toMatchObject({
      dirty: false,
      snapshotId: current?.id,
    });
  } finally {
    context.dispose();
  }
});
