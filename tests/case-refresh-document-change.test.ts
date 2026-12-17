import { processCaseRepair } from "@workers/case-refresh/repair-queue";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  caseRefreshes,
  caseRefreshItems,
  jobPaymentRecords,
  patientAnalysisState,
  patientContextSnapshots,
  patientSnapshotHeads,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { requestCaseRefresh } from "~/lib/services/case-refresh.server";
import { createTestContext } from "./utils/test-env";

describe("document-driven Case Refresh", () => {
  const contextPromise = createTestContext({ seed: false });
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<typeof contextPromise>;

  beforeAll(async () => {
    context = await contextPromise;
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const now = new Date("2026-09-04T11:00:00.000Z");
    await context.db.insert(user).values({
      id: "document-refresh-patient",
      name: "Fixture",
      email: "document-refresh@example.com",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseSets).values({
      id: "document-release",
      gitSha: "document-release-sha",
      lockfileDigest: "sha256:lock",
      migrationHighWaterMark: "0069",
      manifestDigest: "sha256:document-release",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    for (const family of [
      "guideline_recommendation",
      "guideline_analysis",
      "second_opinion",
      "trial_candidate_assessment",
      "molecular_tumor_board",
    ] as const) {
      await context.db.insert(releaseContracts).values({
        id: `document-contract:${family}`,
        releaseSetId: "document-release",
        reportFamily: family,
        model: "gemini-4-hydrogen",
        promptVersion: 1,
        schemaVersion: 1,
        policyVersion: "document-policy",
        requiresPdf: family !== "guideline_recommendation",
        createdAt: now,
      });
    }
    await context.db.insert(patientContextSnapshots).values([
      {
        id: "document-snapshot-old",
        patientId: "document-refresh-patient",
        snapshotLevel: "patient",
        inputHash: "old-snapshot-hash",
        documentCount: 1,
        summary: "old",
        generatedAt: new Date(now.getTime() - 60_000),
        lastAccessedAt: now,
        createdAt: new Date(now.getTime() - 60_000),
      },
      {
        id: "document-snapshot-new",
        patientId: "document-refresh-patient",
        snapshotLevel: "patient",
        inputHash: "new-snapshot-hash",
        metadata: JSON.stringify({ sourceInsights: [] }),
        documentCount: 2,
        summary: "new",
        generatedAt: now,
        lastAccessedAt: now,
        createdAt: now,
      },
    ]);
    await context.db.insert(patientAnalysisState).values({
      id: "document-guideline-state",
      patientId: "document-refresh-patient",
      reportFamily: "guideline_analysis",
      currentness: "stale",
      artifactId: "existing-guideline-artifact",
      snapshotId: "document-snapshot-old",
      reasonCode: "patient_snapshot_changed",
      generatedAt: new Date(now.getTime() - 60_000),
      updatedAt: now,
    });
  });

  afterAll(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("regenerates only the previously available family for zero credits", async () => {
    const receipt = await requestCaseRefresh({
      patientId: "document-refresh-patient",
      trigger: "document_change",
      actorId: null,
      billingOwnerId: "document-refresh-patient",
      snapshotId: "document-snapshot-new",
      idempotencyKey: "document-change-event",
    });
    const items = await context.db
      .select()
      .from(caseRefreshItems)
      .where(eq(caseRefreshItems.refreshId, receipt.refreshId));
    expect(items.map(({ workType }) => workType).sort()).toEqual([
      "guideline_analysis",
      "guideline_recommendation",
    ]);
    const payments = await context.db.select().from(jobPaymentRecords);
    expect(payments).toHaveLength(2);
    expect(
      payments.every(
        ({ paymentStatus, creditsCharged }) =>
          paymentStatus === "free_upgrade" && creditsCharged === 0,
      ),
    ).toBe(true);
  });
  it("replans an artifact-less first result and keys repeated A↔B repair by the source selection", async () => {
    const db = context.db;
    const patientId = "document-refresh-patient";
    const stateId = "first-trial-state";
    const now = new Date();
    const A = "document-snapshot-old";
    const B = "document-snapshot-new";
    await db
      .update(patientContextSnapshots)
      .set({ metadata: JSON.stringify({ sourceInsights: [] }) })
      .where(eq(patientContextSnapshots.id, A));
    await db
      .update(patientAnalysisState)
      .set({ currentness: "excluded" })
      .where(eq(patientAnalysisState.id, "document-guideline-state"));
    await db.insert(patientAnalysisState).values({
      id: stateId,
      patientId,
      reportFamily: "trial_candidate_assessment",
      snapshotId: A,
      releaseSetId: "document-release",
      currentness: "stale",
      reasonCode: "validated",
      updatedAt: now,
    });
    await db
      .insert(patientSnapshotHeads)
      .values({ patientId, snapshotId: A })
      .onConflictDoUpdate({
        target: patientSnapshotHeads.patientId,
        set: { snapshotId: A },
      });

    const ids: string[] = [];
    const repair = () =>
      processCaseRepair(context.env, {
        version: 1,
        type: "case_repair",
        lane: "drift",
        id: patientId,
      });
    for (const snapshotId of [B, A, B]) {
      await db
        .update(patientSnapshotHeads)
        .set({ snapshotId })
        .where(eq(patientSnapshotHeads.patientId, patientId));
      await repair();
      // Repeating the same evidence head before or after a duplicate wake
      // must neither allocate a second receipt nor update its selection.
      await repair();
      const state = await db.query.patientAnalysisState.findFirst({
        where: eq(patientAnalysisState.id, stateId),
      });
      expect(state?.snapshotId).toBe(snapshotId);
      expect(state?.refreshId).toBeTruthy();
      if (!state?.refreshId || !state.refreshItemId)
        throw new Error("Selection missing");
      ids.push(state.refreshId);
      await db
        .update(caseRefreshes)
        .set({ status: "completed", completedAt: now })
        .where(eq(caseRefreshes.id, state.refreshId));
      await db
        .update(caseRefreshItems)
        .set({ status: "completed", completedAt: now })
        .where(eq(caseRefreshItems.id, state.refreshItemId));
      await db
        .update(patientAnalysisState)
        .set({
          artifactId: `test:${state.refreshItemId}`,
          currentness: "current",
        })
        .where(eq(patientAnalysisState.id, stateId));
    }
    expect(new Set(ids).size).toBe(3);
    expect(
      (await db.query.caseRefreshes.findMany()).filter(
        (row) =>
          ids.includes(row.id) &&
          row.planningCommand?.includes(":snapshot-change:"),
      ),
    ).toHaveLength(3);
  });
});
