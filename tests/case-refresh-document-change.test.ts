import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  caseRefreshItems,
  jobPaymentRecords,
  patientAnalysisState,
  patientContextSnapshots,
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
});
