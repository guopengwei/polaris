import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  patientContextSnapshots,
  patientResolutionCommands,
  patientSnapshotHeads,
} from "~/lib/database/schema";
import { claimResolutionCommand } from "~/lib/services/patient-action-commands.server";
import { getPatientActionDetails } from "~/lib/services/patient-action-queries.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import { dispose, fixture } from "./utils/patient-actions-fixture";

it("uses one canonical selection for reads and claims through A→B→A, invalidation, and explicit clearing", async () => {
  const context = await fixture();
  const { db } = context;
  const patientId = "patient-fixture";
  try {
    const a = await getLatestPatientSnapshot(db, patientId);
    if (!a) throw Error("missing fixture");
    const later = new Date(a.generatedAt.getTime() + 10000);
    await db.insert(patientContextSnapshots).values({
      ...a,
      id: "snapshot-b",
      inputHash: "other",
      generatedAt: later,
      createdAt: later,
    });
    expect((await getLatestPatientSnapshot(db, patientId))?.id).toBe(
      "snapshot-b",
    );
    await db
      .insert(patientSnapshotHeads)
      .values({ patientId, snapshotId: "snapshot-b", revision: 1 });
    const set = async (
      snapshotId: string | null,
      dirty: boolean,
      revision: number,
    ) =>
      db
        .update(patientSnapshotHeads)
        .set({ snapshotId, dirty, revision })
        .where(eq(patientSnapshotHeads.patientId, patientId));
    await set(a.id, false, 2);
    const { issue, snapshotId } = await getPatientActionDetails(
      patientId,
      patientId,
      "review:condition-review",
    );
    expect(snapshotId).toBe(a.id);
    const claim = (snapshotId: string | null) =>
      claimResolutionCommand({
        patientId,
        actorId: patientId,
        issueId: issue.id,
        sourceRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        commandKind: "resolve",
        decision: JSON.stringify({ type: "exclude", reason: "fixture" }),
        evidenceReferences: JSON.stringify({ snapshotId }),
        reviewerAuthority: "patient-confirmed",
        idempotencyKey: "select-original",
      });
    await expect(claim("snapshot-b")).rejects.toMatchObject({ status: 409 });
    await set(a.id, true, 3);
    await expect(claim(snapshotId)).rejects.toMatchObject({ status: 409 });
    await expect(claim(null)).rejects.toMatchObject({ status: 409 });
    await set(null, false, 4);
    expect(await getLatestPatientSnapshot(db, patientId)).toBeUndefined();
    await expect(claim("snapshot-b")).rejects.toMatchObject({ status: 409 });
    await set(a.id, false, 5);
    await expect(claim(snapshotId)).resolves.toMatchObject({
      issueId: issue.id,
    });
    expect(await db.select().from(patientResolutionCommands)).toHaveLength(1);
  } finally {
    dispose(context);
  }
});
