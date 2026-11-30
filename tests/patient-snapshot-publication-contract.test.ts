import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  patientContextSnapshots,
  patientProfiles,
  patientSnapshotHeads,
  user,
} from "~/lib/database/schema";
import { PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION } from "~/lib/documents/metadata-contracts";
import {
  ensureLatestSnapshot,
  updatePatientContextSnapshot,
} from "~/lib/services/patient-context.server";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeAll(async () => {
  context = await createTestContext({ seed: false });
});
afterAll(() => context.dispose());

async function seedPatient() {
  const id = randomUUID();
  const now = new Date();
  await context.db.insert(user).values({
    id,
    name: "Fixture",
    email: `${id}@example.test`,
    emailVerified: true,
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

it("keeps update's identity projection and reserves metadata repair for ensure", async () => {
  const patientId = await seedPatient();
  expect(await ensureLatestSnapshot(context.db, patientId)).toBeNull();
  expect(await updatePatientContextSnapshot(context.db, patientId)).toEqual({
    hash: "",
    updated: false,
    snapshotId: null,
  });
  await context.db.insert(patientProfiles).values({
    patientId,
    primaryDiagnosis: "Fixture diagnosis",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  const created = await updatePatientContextSnapshot(context.db, patientId);
  expect(created.updated).toBe(true);
  expect(created.snapshotId).toBeTruthy();
  await context.db
    .update(patientContextSnapshots)
    .set({ schemaVersion: 1, metadata: null })
    .where(eq(patientContextSnapshots.patientId, patientId));
  expect(await updatePatientContextSnapshot(context.db, patientId)).toEqual({
    ...created,
    updated: false,
  });
  const before = await context.db.query.patientContextSnapshots.findFirst({
    where: eq(patientContextSnapshots.patientId, patientId),
  });
  expect(before).toMatchObject({ schemaVersion: 1, metadata: null });
  const view = await ensureLatestSnapshot(context.db, patientId, {
    language: "zh",
  });
  expect(view).toMatchObject({
    id: created.snapshotId,
    inputHash: created.hash,
    schemaVersion: PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
  });
  expect(view?.summary).not.toBe(before?.summary);
  expect(JSON.parse(view?.metadata ?? "{}").schemaVersion).toBe(
    PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
  );
  const stored = await context.db.query.patientContextSnapshots.findFirst({
    where: eq(patientContextSnapshots.patientId, patientId),
  });
  expect(stored?.summary).toBe(before?.summary);
});

it("rebuilds from new evidence when a mutation invalidates the in-flight publication", async () => {
  const patientId = await seedPatient();
  await context.db.insert(patientProfiles).values({
    patientId,
    primaryDiagnosis: "Earlier finding",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  // Interleave a real source mutation between snapshot insert and head CAS.
  await context.db.run(sql`CREATE TEMP TRIGGER change_context_before_publish
    AFTER INSERT ON patient_context_snapshots
    BEGIN
      UPDATE patient_profiles SET primary_diagnosis = 'Newer finding'
      WHERE patient_id = NEW.patient_id AND primary_diagnosis = 'Earlier finding';
    END`);
  try {
    const snapshot = await ensureLatestSnapshot(context.db, patientId);
    expect(snapshot?.summary).toContain("Newer finding");
    const head = await context.db.query.patientSnapshotHeads.findFirst({
      where: eq(patientSnapshotHeads.patientId, patientId),
    });
    expect(head).toMatchObject({ snapshotId: snapshot?.id, dirty: false });
    expect(
      await context.db.query.patientContextSnapshots.findMany({
        where: eq(patientContextSnapshots.patientId, patientId),
      }),
    ).toHaveLength(2);
  } finally {
    await context.db.run(sql`DROP TRIGGER change_context_before_publish`);
  }
});
