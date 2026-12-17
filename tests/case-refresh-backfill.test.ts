import type { Env } from "@workers/shared/bindings";
import { and, count, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  analysisArtifactProvenance,
  caseRefreshHistoryInventory,
  caseRefreshMigrationCohorts,
  clinicalReviewTasks,
  deepSearchReports,
  molecularTumorBoardReports,
  patientAnalysisState,
  patientContextSnapshots,
} from "~/lib/database/schema";
import {
  runCaseRefreshHistoryBackfillBatch,
  startCaseRefreshHistoryBackfill,
} from "~/lib/services/case-refresh-backfill.server";
import { createTestContext } from "./utils/test-env";

const PATIENT_ID = "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ";

describe("Case Refresh historical backfill", () => {
  const contextPromise = createTestContext();
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<typeof contextPromise>;

  beforeAll(async () => {
    context = await contextPromise;
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const now = new Date("2026-09-04T09:00:00.000Z");
    await context.db.insert(molecularTumorBoardReports).values({
      id: "legacy-mtb-with-unknown-snapshot",
      patientId: PATIENT_ID,
      pathologyDocumentId: "legacy-pathology",
      genomicsDocumentId: "legacy-genomics",
      inputHash: "legacy-input-hash",
      status: "completed",
      agent: "legacy-model",
      language: "en",
      promptVersion: 4,
      schemaVersion: 1,
      reportMarkdown: "legacy report",
      pdfKey: "reports/legacy-mtb.pdf",
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  });

  afterAll(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("inventories all durable history and requires review instead of guessing", async () => {
    const { cohortId } = await startCaseRefreshHistoryBackfill({
      env: context.env,
      adminUserId: "admin_user_default",
      reason: "acceptance test",
    });
    context.queues.caseRefresh.drain();

    let completed = false;
    for (let pass = 0; pass < 100 && !completed; pass += 1) {
      const result = await runCaseRefreshHistoryBackfillBatch({
        env: context.env,
        cohortId,
        limit: 10,
        now: new Date(`2026-09-04T09:${String(pass).padStart(2, "0")}:00.000Z`),
      });
      completed = result?.completed ?? true;
    }
    expect(completed).toBe(true);

    const cohort = await context.db.query.caseRefreshMigrationCohorts.findFirst(
      {
        where: eq(caseRefreshMigrationCohorts.id, cohortId),
      },
    );
    expect(cohort).toMatchObject({
      status: "completed",
      phase: "verify",
      consecutiveZeroScans: 2,
    });
    const inventory = await context.db
      .select({ value: count() })
      .from(caseRefreshHistoryInventory);
    expect(Number(inventory[0]?.value ?? 0)).toBeGreaterThan(0);

    const provenance =
      await context.db.query.analysisArtifactProvenance.findFirst({
        where: and(
          eq(
            analysisArtifactProvenance.artifactId,
            "legacy-mtb-with-unknown-snapshot",
          ),
          eq(analysisArtifactProvenance.policyVersion, "legacy_unknown"),
        ),
      });
    expect(provenance).toMatchObject({
      releaseSetId: null,
      snapshotId: null,
      model: "legacy-model",
    });
    expect(
      await context.db.query.clinicalReviewTasks.findFirst({
        where: and(
          eq(clinicalReviewTasks.kind, "migration_ambiguity"),
          eq(clinicalReviewTasks.inputFingerprint, provenance?.id ?? ""),
        ),
      }),
    ).toBeTruthy();

    const before = Number(inventory[0]?.value ?? 0);
    await expect(
      runCaseRefreshHistoryBackfillBatch({
        env: context.env,
        cohortId,
        limit: 10,
      }),
    ).resolves.toBeNull();
    const after = await context.db
      .select({ value: count() })
      .from(caseRefreshHistoryInventory);
    expect(Number(after[0]?.value ?? 0)).toBe(before);
  });

  it("inventories invalid rows, never replaces a selected report and counts data changes before convergence", async () => {
    const { db, env } = context;
    const now = new Date("2026-09-05T00:00:00Z");
    await db
      .insert(patientContextSnapshots)
      .values({
        id: "historical-input",
        patientId: PATIENT_ID,
        inputHash: "historic-only",
        schemaVersion: 1,
        snapshotLevel: "patient",
        summary: "fixture",
        documentCount: 1,
        generatedAt: now,
        lastAccessedAt: now,
        createdAt: now,
      });
    const base = {
      patientId: PATIENT_ID,
      patientSnapshotId: "historical-input",
      userQuery: "fixture",
      fullReport: "synthetic archived report",
      pdfKey: "legacy/fixture.pdf",
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(deepSearchReports).values([
      { ...base, id: "failed-report", status: "failed" },
      {
        ...base,
        id: "job-without-result",
        status: "completed",
        fullReport: null,
      },
      {
        ...base,
        id: "published-item",
        status: "completed",
        generationKey: "case-refresh-item:other",
      },
      { ...base, id: "same-time", status: "completed" },
      {
        ...base,
        id: "newer",
        status: "completed",
        completedAt: new Date(now.getTime() + 60_000),
      },
    ]);
    const [canonical] = await db
      .insert(patientAnalysisState)
      .values({
        id: "already-selected",
        patientId: PATIENT_ID,
        reportFamily: "deep_search",
        artifactId: "selected",
        currentness: "current",
        snapshotId: "historical-input",
        generatedAt: now,
        updatedAt: now,
        revision: 8,
      })
      .returning();
    const { cohortId } = await startCaseRefreshHistoryBackfill({
      env,
      adminUserId: "admin_user_default",
      reason: "fixture",
    });
    const pass = async () => {
      for (let i = 0; i < 13; i++)
        await runCaseRefreshHistoryBackfillBatch({ env, cohortId });
      return db.query.caseRefreshMigrationCohorts.findFirst({
        where: eq(caseRefreshMigrationCohorts.id, cohortId),
      });
    };
    await pass();
    const rows = () =>
      db
        .select()
        .from(caseRefreshHistoryInventory)
        .where(
          eq(caseRefreshHistoryInventory.sourceType, "deep_search_reports"),
        );
    const inventory = await rows();
    expect(
      inventory
        .filter((row) => row.representationType === "artifact_provenance")
        .map((row) => row.sourceId)
        .sort(),
    ).toEqual(["newer", "same-time"]);
    expect(inventory).toHaveLength(5);
    expect((await pass())?.consecutiveZeroScans).toBe(1);
    await db
      .update(deepSearchReports)
      .set({ pdfKey: "legacy/revised.pdf" })
      .where(eq(deepSearchReports.id, "same-time"));
    await db
      .update(deepSearchReports)
      .set({ status: "completed" })
      .where(eq(deepSearchReports.id, "failed-report"));
    expect((await pass())?.consecutiveZeroScans).toBe(0);
    expect(
      (await rows()).find((row) => row.sourceId === "same-time")?.fingerprint,
    ).not.toBe(
      inventory.find((row) => row.sourceId === "same-time")?.fingerprint,
    );
    expect(
      (await rows()).find((row) => row.sourceId === "failed-report")
        ?.representationType,
    ).toBe("artifact_provenance");
    expect((await pass())?.consecutiveZeroScans).toBe(1);
    expect((await pass())?.status).toBe("completed");
    expect(
      await db.query.patientAnalysisState.findFirst({
        where: eq(patientAnalysisState.id, "already-selected"),
      }),
    ).toEqual(canonical);
  });

  it("seeds an absent family once as stale and keeps its revision stable on replay", async () => {
    const { db, env } = context;
    const now = new Date("2026-09-06T00:00:00Z");
    const patientId = "admin_user_default";
    await db
      .insert(patientContextSnapshots)
      .values({
        id: "historic-snapshot",
        patientId,
        inputHash: "historic-only-2",
        schemaVersion: 1,
        snapshotLevel: "patient",
        summary: "fixture",
        documentCount: 1,
        generatedAt: now,
        lastAccessedAt: now,
        createdAt: now,
      });
    await db
      .insert(deepSearchReports)
      .values({
        id: "legacy-seed",
        patientId,
        patientSnapshotId: "historic-snapshot",
        status: "completed",
        userQuery: "fixture",
        fullReport: "synthetic archived report",
        pdfKey: "legacy/fixture.pdf",
        completedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    const { cohortId } = await startCaseRefreshHistoryBackfill({
      env,
      adminUserId: patientId,
      reason: "fixture",
    });
    for (let i = 0; i < 42; i++)
      await runCaseRefreshHistoryBackfillBatch({ env, cohortId });
    expect(
      await db.query.patientAnalysisState.findFirst({
        where: eq(patientAnalysisState.artifactId, "legacy-seed"),
      }),
    ).toMatchObject({
      revision: 1,
      currentness: "stale",
      releaseSetId: null,
      refreshId: null,
    });
  });
});
