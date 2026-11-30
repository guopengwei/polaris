import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  caseRefreshes,
  caseRefreshItems,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
} from "~/lib/database/schema";
import { claimResolutionCommand } from "~/lib/services/patient-action-commands.server";
import { getPatientActions } from "~/lib/services/patient-action-queries.server";
import { retryPatientAction } from "~/lib/services/patient-action-recovery.server";
import { getNextPatientRetryTime } from "~/lib/services/patient-recovery-lineage.server";
import { dispose, fixture } from "./utils/patient-actions-fixture";

it("recovers a failure against changed records with linked free work and keeps the root cooldown", async () => {
  const context = await fixture();
  const now = new Date();
  try {
    const id = "item:molecular_tumor_board";
    await context.db.insert(llmJobs).values({
      id: "original-job",
      worker: "genomics",
      jobType: "analysis",
      patientId: "patient-fixture",
      status: "failed",
      requestKey: "original-job",
      idempotencyKey: "original-job",
      payload: "{}",
      availableAt: now,
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(jobPaymentRecords).values({
      id: "original-payment",
      userId: "patient-fixture",
      serviceType: "molecular_tumor_board",
      jobId: "original-job",
      paymentStatus: "refunded",
      creditsCharged: 0,
      createdAt: now,
      updatedAt: now,
    });
    await context.db
      .update(caseRefreshItems)
      .set({
        canonicalJobId: "original-job",
        paymentRecordId: "original-payment",
      })
      .where(eq(caseRefreshItems.id, id));
    await context.db.insert(patientAnalysisState).values({
      id: "mtb-projection",
      patientId: "patient-fixture",
      reportFamily: "molecular_tumor_board",
      refreshItemId: id,
      snapshotId: "snapshot",
      releaseSetId: "release",
      currentness: "failed",
      updatedAt: now,
    });
    await context.db.insert(patientContextSnapshots).values({
      id: "corrected-snapshot",
      patientId: "patient-fixture",
      snapshotLevel: "patient",
      inputHash: "corrected",
      summary: "Corrected synthetic records",
      documentCount: 1,
      generatedAt: now,
      createdAt: now,
      lastAccessedAt: now,
    });
    const issue = (
      await getPatientActions("patient-fixture", "patient-fixture")
    ).issues.find((issue) => issue.id === `failure:${id}`);
    if (!issue) throw new Error("missing_issue");
    const input = {
      patientId: "patient-fixture",
      actorId: "patient-fixture",
      issueId: issue.id,
      expectedRevision: issue.revision,
      sourceFingerprint: issue.fingerprint,
      idempotencyKey: "corrected-recovery",
    };
    const result = await retryPatientAction(input).catch(async (error) => {
      if (error instanceof Response)
        throw new Error(`${error.status}:${await error.text()}`);
      throw error;
    });
    expect(
      await retryPatientAction(input).catch(async (error) => {
        if (error instanceof Response)
          throw new Error(`${error.status}:${await error.text()}`);
        throw error;
      }),
    ).toEqual(result);
    expect(result).toHaveProperty("refreshId");
    const replacements = (await context.db.select().from(caseRefreshes)).filter(
      (refresh) => refresh.id !== "refresh",
    );
    expect(replacements).toEqual([
      expect.objectContaining({
        snapshotId: "corrected-snapshot",
        reasonCode: "patient_recovery",
      }),
    ]);
    const replacement = replacements[0];
    if (!replacement) throw new Error("missing_replacement");
    const replacementItems = (
      await context.db.select().from(caseRefreshItems)
    ).filter((item) => item.refreshId === replacement.id);
    expect(replacementItems.map((item) => item.workType)).toEqual([
      "molecular_tumor_board",
    ]);
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, id),
      }),
    ).toMatchObject({
      status: "failed",
      canonicalJobId: "original-job",
      paymentRecordId: "original-payment",
    });
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, "item:trial_candidate_assessment"),
      }),
    ).toMatchObject({ status: "failed" });
    expect(
      (await context.db.select().from(jobPaymentRecords)).filter(
        (payment) => payment.id !== "original-payment",
      ),
    ).toEqual([
      expect.objectContaining({
        creditsCharged: 0,
        paymentStatus: "free_upgrade",
      }),
    ]);
    const newItem = replacementItems[0];
    if (!newItem) throw new Error("missing_replacement_item");
    await context.db
      .update(caseRefreshItems)
      .set({ status: "failed", revision: 2 })
      .where(eq(caseRefreshItems.id, newItem.id));
    expect(
      await getNextPatientRetryTime(
        "patient-fixture",
        `failure:${newItem.id}`,
        now,
      ),
    ).toEqual(
      await getNextPatientRetryTime("patient-fixture", `failure:${id}`, now),
    );
    await expect(
      claimResolutionCommand(
        {
          patientId: "patient-fixture",
          actorId: "patient-fixture",
          issueId: `failure:${newItem.id}`,
          reviewerAuthority: "patient-confirmed",
          sourceRevision: 2,
          sourceFingerprint: "current",
          idempotencyKey: "repeat-too-soon",
          commandKind: "retry",
          decision: "{}",
          evidenceReferences: JSON.stringify({
            recoveryRootIssueId: `failure:${id}`,
          }),
        },
        now,
      ),
    ).rejects.toMatchObject({ status: 429 });
  } finally {
    dispose(context);
  }
});
