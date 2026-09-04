import type { Env } from "@workers/shared/bindings";
import { and, count, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  analysisArtifactProvenance,
  caseRefreshHistoryInventory,
  caseRefreshMigrationCohorts,
  clinicalReviewTasks,
  molecularTumorBoardReports,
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
});
