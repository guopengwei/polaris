import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  CLINICAL_REPORT_REQUIRES_REVIEW_CODE,
  CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE,
} from "~/lib/clinical/report-release-safety";
import {
  deepSearchCitations,
  deepSearchReports,
  deepSearchRounds,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { buildAssistantSupplementalContext } from "~/lib/services/assistant-context.server";
import { createTestContext } from "./utils/test-env";

describe("deep search legacy report release safety", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getDeepSearchReport: typeof import("~/lib/services/deep-search-worker.server").getDeepSearchReport;
  let listDeepSearchReports: typeof import("~/lib/services/deep-search-worker.server").listDeepSearchReports;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const service = await import("~/lib/services/deep-search-worker.server");
    getDeepSearchReport = service.getDeepSearchReport;
    listDeepSearchReports = service.listDeepSearchReports;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(deepSearchCitations).run();
    await context.db.delete(deepSearchRounds).run();
    await context.db.delete(deepSearchReports).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(user).run();
  });

  async function seedCompletedReport(fullReport: string) {
    const patientId = randomUUID();
    const reportId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Deep Search Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(deepSearchReports).values({
      id: reportId,
      patientId,
      patientSnapshotId: null,
      userQuery: "What evidence is available?",
      status: "completed",
      totalRounds: 1,
      currentRound: 1,
      biomarkerContext: null,
      fullReport,
      pdfKey: `reports/${reportId}.pdf`,
      citationCount: 0,
      model: "test-model",
      metadata: null,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    return { patientId, reportId, now };
  }

  it("withholds an unsafe completed report from list and detail readers", async () => {
    const seeded = await seedCompletedReport(
      "## Recommendations\n- Start pembrolizumab 200 mg now.",
    );

    const [summary] = await listDeepSearchReports(seeded.patientId);
    expect(summary).toMatchObject({
      id: seeded.reportId,
      status: "failed",
      pdfKey: null,
      phase: null,
    });

    const detail = await getDeepSearchReport(
      seeded.patientId,
      seeded.reportId,
      "en",
    );
    expect(detail?.report).toMatchObject({
      status: "failed",
      pdfKey: null,
      fullReport: null,
      metadata: {
        releaseStatus: "requires_review",
        releaseReason: CLINICAL_REPORT_REQUIRES_REVIEW_CODE,
        releaseMessage: CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE,
      },
    });
    expect(detail?.rounds).toEqual([]);
    expect(detail?.citations).toEqual([]);
    const assistantContext = await buildAssistantSupplementalContext(
      context.db,
      seeded.patientId,
    );
    expect(assistantContext).not.toContain("Start pembrolizumab");
  });

  it("withholds a legacy report when a persisted round contains a directive", async () => {
    const seeded = await seedCompletedReport(
      "## Executive Summary\nEvidence-navigation summary only.",
    );
    await context.db.insert(deepSearchRounds).values({
      id: randomUUID(),
      reportId: seeded.reportId,
      roundNumber: 1,
      queryUsed: "grounded query",
      searchResults: JSON.stringify({
        keyFindings: [],
        recommendations: [
          { action: "Increase the dose immediately.", citationKeys: [] },
        ],
      }),
      rawResponse: "provider payload is not patient-visible",
      findingsSummary: "Evidence-navigation summary only.",
      sourceCount: 0,
      completedAt: seeded.now,
      createdAt: seeded.now,
      updatedAt: seeded.now,
    });

    const detail = await getDeepSearchReport(
      seeded.patientId,
      seeded.reportId,
      "en",
    );
    expect(detail?.report.status).toBe("failed");
    expect(detail?.report.fullReport).toBeNull();
    expect(detail?.rounds).toEqual([]);
  });
});
