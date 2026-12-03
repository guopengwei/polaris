import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  molecularTumorBoardReports,
  patientContextSnapshots,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
  user,
} from "~/lib/database/schema";
import { getReportIndex } from "~/lib/services/report-index.server";
import { createTestContext } from "./utils/test-env";

describe("report index service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const patientId = "report-index-patient";
  const now = new Date("2026-08-30T08:00:00.000Z");
  const legacyMicrosecondsDate = new Date(
    Date.parse("2026-06-19T09:40:00.000Z") * 1000,
  );

  beforeAll(async () => {
    context = await createTestContext({ maxBoundParameters: 100 });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    await context.db.insert(user).values({
      id: patientId,
      name: "Index Patient",
      email: "index-patient@example.test",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientContextSnapshots).values([
      {
        id: "snapshot-old",
        patientId,
        snapshotLevel: "full",
        inputHash: "old-hash",
        documentCount: 1,
        summary: "old",
        generatedAt: new Date("2026-08-28T08:00:00.000Z"),
        lastAccessedAt: now,
        createdAt: now,
      },
      {
        id: "snapshot-current",
        patientId,
        snapshotLevel: "full",
        inputHash: "current-hash",
        documentCount: 2,
        summary: "current",
        generatedAt: now,
        lastAccessedAt: now,
        createdAt: now,
      },
    ]);
    await context.db.insert(guidelineAnalysisRuns).values({
      id: "guideline-artifact",
      patientId,
      guidelineId: "guideline-1",
      snapshotId: "snapshot-old",
      contextHash: "guideline-context",
      language: "fr",
      analysis: "{}",
      status: "completed",
      model: "test",
      generatedAt: new Date("2026-08-29T01:00:00.000Z"),
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(trialMatchingJobs).values({
      id: "trial-artifact",
      patientId,
      requestedBy: patientId,
      snapshotId: "snapshot-current",
      contextHash: "trial-context",
      language: "ar",
      status: "completed",
      completedAt: new Date("2026-08-29T02:00:00.000Z"),
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(trialSearchPdfs).values({
      id: "different-trial-artifact",
      patientId,
      contextHash: "trial-context",
      promptVersion: 1,
      schemaVersion: 1,
      pdfKey: "reports/old-trial.pdf",
      matchCount: 0,
      createdAt: now,
    });
    await context.db.insert(secondOpinionReports).values({
      id: "second-opinion-artifact",
      analysisRunId: "guideline-artifact",
      patientId,
      guidelineId: "guideline-1",
      contextHash: "second-context",
      report: "{}",
      language: "de",
      status: "failed",
      model: "test",
      generatedAt: new Date("2026-08-29T03:00:00.000Z"),
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(deepSearchReports).values({
      id: "deep-search-artifact",
      patientId,
      patientSnapshotId: "snapshot-current",
      userQuery: "query",
      status: "completed",
      reportManifest: JSON.stringify({ effectiveLanguage: "es" }),
      completedAt: new Date("2026-08-29T04:00:00.000Z"),
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(molecularTumorBoardReports).values({
      id: "mtb-artifact",
      patientId,
      pathologyDocumentId: "pathology",
      genomicsDocumentId: "genomics",
      inputHash: "mtb-input",
      status: "completed",
      agent: "test",
      language: "ja",
      completedAt: new Date("2026-08-29T05:00:00.000Z"),
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(molecularTumorBoardReports).values({
      id: "mtb-legacy-microseconds",
      patientId,
      pathologyDocumentId: "legacy-pathology",
      genomicsDocumentId: "legacy-genomics",
      inputHash: "mtb-legacy-input",
      status: "failed",
      agent: "test",
      language: "zh",
      lastError: "legacy failure",
      createdAt: legacyMicrosecondsDate,
      updatedAt: legacyMicrosecondsDate,
    });
  });

  afterAll(async () => {
    await context.db
      .delete(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.patientId, patientId));
    await context.db
      .delete(deepSearchReports)
      .where(eq(deepSearchReports.patientId, patientId));
    await context.db
      .delete(secondOpinionReports)
      .where(eq(secondOpinionReports.patientId, patientId));
    await context.db
      .delete(trialMatchingJobs)
      .where(eq(trialMatchingJobs.patientId, patientId));
    await context.db
      .delete(guidelineAnalysisRuns)
      .where(eq(guidelineAnalysisRuns.patientId, patientId));
    await context.db
      .delete(patientContextSnapshots)
      .where(eq(patientContextSnapshots.patientId, patientId));
    await context.db.delete(user).where(eq(user.id, patientId));
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("normalizes all five families while keeping failed work out of history", async () => {
    const result = await getReportIndex({
      patientIds: [patientId],
      scope: "patient",
    });

    expect(result.families.map((family) => family.family)).toEqual([
      "guideline",
      "trial-candidate",
      "second-opinion",
      "deep-search",
      "molecular-tumor-board",
    ]);
    expect(
      result.families.find((family) => family.family === "second-opinion"),
    ).toMatchObject({
      latestStatus: "failed",
      failureText: "report_generation_failed",
    });
    expect(result.artifacts).toHaveLength(4);
    expect(
      result.artifacts.find((artifact) => artifact.family === "guideline"),
    ).toMatchObject({ effectiveLanguage: "fr", snapshotFreshness: "stale" });
    expect(
      result.artifacts.find((artifact) => artifact.family === "deep-search")
        ?.destination,
    ).toContain("/reports/deep-search/deep-search-artifact");
    expect(
      result.artifacts.find(
        (artifact) => artifact.family === "trial-candidate",
      ),
    ).toMatchObject({ pdfAvailable: false });
    expect(
      result.families.find(
        (family) => family.family === "molecular-tumor-board",
      ),
    ).toMatchObject({
      latestStatus: "completed",
      updatedAt: "2026-08-30T08:00:00.000Z",
    });
  });

  it("applies family and date filters before stable pagination", async () => {
    const result = await getReportIndex({
      patientIds: [patientId],
      scope: "support",
      family: "trial-candidate",
      from: new Date("2026-08-29T00:00:00.000Z"),
      to: new Date("2026-08-29T23:59:59.999Z"),
      page: 1,
      pageSize: 1,
    });

    expect(result.total).toBe(1);
    expect(result.artifacts[0]).toMatchObject({
      family: "trial-candidate",
      effectiveLanguage: "ar",
      snapshotFreshness: "current",
    });
    expect(result.artifacts[0]?.destination).toContain(
      `/dashboard/support/patients/${patientId}/reports/trial-search/trial-artifact`,
    );
  });
  it("includes a legacy millisecond report at both inclusive date boundaries", async () => {
    const instant = new Date("2026-06-19T09:40:00.123Z");
    const stamp = sql`${instant.getTime()}`;
    const id = "legacy-date-boundary";
    await context.db.insert(deepSearchReports).values({
      id,
      patientId,
      userQuery: "fixture",
      status: "completed",
      createdAt: stamp,
      updatedAt: stamp,
      completedAt: stamp,
    });
    try {
      const result = await getReportIndex({
        patientIds: [patientId],
        scope: "support",
        family: "deep-search",
        from: instant,
        to: instant,
      });
      expect(result.total).toBe(1);
    } finally {
      await context.db
        .delete(deepSearchReports)
        .where(eq(deepSearchReports.id, id));
    }
  });
  it("keeps all tied trial reports reachable on deep pages under D1's bind cap", async () => {
    const ids = Array.from(
      { length: 105 },
      (_, i) => `tie-${String(i).padStart(3, "0")}`,
    );
    for (const id of [...ids].reverse())
      await context.db.insert(trialMatchingJobs).values({
        id,
        patientId,
        requestedBy: patientId,
        snapshotId: "snapshot-current",
        contextHash: id,
        language: "en",
        status: "completed",
        completedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    const seen: string[] = [];
    for (let page = 1; page <= 6; page++) {
      const result = await getReportIndex({
        patientIds: [patientId],
        scope: "patient",
        family: "trial-candidate",
        from: now,
        page,
      });
      expect(result.total).toBe(ids.length);
      seen.push(...result.artifacts.map((row) => row.artifactId));
    }
    expect(seen).toEqual(ids);
  });
});
