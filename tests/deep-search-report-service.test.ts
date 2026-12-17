import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { deepSearchReports, user } from "~/lib/database/schema";
import {
  getDeepSearchReport,
  listDeepSearchReports,
} from "~/lib/services/deep-search-worker.server";

import { createTestContext } from "./utils/test-env";

describe("deep search report service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (
      globalThis as typeof globalThis & {
        __CLOUDFLARE_ENV__?: unknown;
      }
    ).__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("returns only provider-neutral metadata to the report viewer", async () => {
    const now = new Date("2026-08-18T00:00:00.000Z");
    const patientId = randomUUID();
    const reportId = randomUUID();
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
      userQuery: "What evidence exists?",
      status: "failed",
      totalRounds: 3,
      currentRound: 0,
      biomarkerContext: null,
      fullReport: null,
      pdfKey: null,
      citationCount: 0,
      model: "internal-model-name",
      metadata: JSON.stringify({
        phase: "researching",
        failureCode: "grounding_unavailable",
        error: "Research sources could not be verified.",
        roundModel: "internal-round-model",
        finalReportModel: "internal-final-model",
        queueTraceId: "internal-trace",
        activeRunId: "internal-run",
      }),
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const result = await getDeepSearchReport(patientId, reportId, "en");
    const [summary] = await listDeepSearchReports(patientId, {
      reportId,
      limit: 1,
    });
    expect(summary).toEqual(
      expect.objectContaining({
        id: reportId,
        status: "failed",
        updatedAt: result?.report.updatedAt,
      }),
    );
    expect(summary).not.toHaveProperty("fullReport");
    expect(summary).not.toHaveProperty("metadata");
    expect(
      await listDeepSearchReports(randomUUID(), { reportId, limit: 1 }),
    ).toEqual([]);
    expect(
      await listDeepSearchReports(patientId, {
        reportId: randomUUID(),
        limit: 1,
      }),
    ).toEqual([]);

    expect(result?.report.metadata).toEqual({
      phase: "researching",
      failureCode: "grounding_unavailable",
      error: "Research sources could not be verified.",
    });
    expect(JSON.stringify(result?.report.metadata)).not.toMatch(
      /internal|model|trace/iu,
    );
  });
});
