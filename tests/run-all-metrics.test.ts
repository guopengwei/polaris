import { describe, expect, it } from "vitest";
import { buildRunAllOutcomeMetrics } from "~/lib/services/run-all-metrics";

describe("run-all outcome metrics", () => {
  it("emits versioned PHI-safe parent and child dimensions", () => {
    const events = buildRunAllOutcomeMetrics({
      run: {
        patientId: "patient-must-not-appear",
        orchestrationVersion: 2,
        status: "completed",
        lastError: null,
        createdAt: new Date("2026-08-28T00:00:00.000Z"),
        completedAt: new Date("2026-08-28T00:01:00.000Z"),
      },
      children: [
        {
          id: "recommendation-child",
          tool: "guidelineRecommendation",
          status: "skipped",
          sanitizedErrorCode: "guideline_recommendation_not_applicable",
          lastError: "guideline_recommendation_not_applicable",
          payload: null,
          requiresPayment: false,
          paymentRecordId: null,
          createdAt: new Date("2026-08-28T00:00:00.000Z"),
          completedAt: new Date("2026-08-28T00:00:05.000Z"),
          updatedAt: new Date("2026-08-28T00:00:05.000Z"),
        },
        {
          id: "trial-child",
          tool: "trials",
          status: "completed",
          sanitizedErrorCode: null,
          lastError: null,
          payload: null,
          requiresPayment: true,
          paymentRecordId: "trial-payment",
          createdAt: new Date("2026-08-28T00:00:00.000Z"),
          completedAt: new Date("2026-08-28T00:01:00.000Z"),
          updatedAt: new Date("2026-08-28T00:01:00.000Z"),
        },
      ],
      payments: [{ id: "trial-payment", paymentStatus: "charged" }],
    });

    expect(events).toEqual([
      {
        dims: {
          orchestrationVersion: "v2",
          parentOutcome: "completed",
          childTool: "parent",
          outcome: "completed",
          outcomeCode: "none",
          paymentSettlement: "not_applicable",
        },
        values: { count: 1, durationMs: 60_000 },
      },
      {
        dims: {
          orchestrationVersion: "v2",
          parentOutcome: "completed",
          childTool: "guidelineRecommendation",
          outcome: "not_applicable",
          outcomeCode: "guideline_recommendation_not_applicable",
          paymentSettlement: "not_applicable",
        },
        values: { count: 1, durationMs: 5_000 },
      },
      {
        dims: {
          orchestrationVersion: "v2",
          parentOutcome: "completed",
          childTool: "trials",
          outcome: "completed",
          outcomeCode: "completed",
          paymentSettlement: "charged",
        },
        values: { count: 1, durationMs: 60_000 },
      },
    ]);
    expect(JSON.stringify(events)).not.toContain("patient-must-not-appear");
  });
});
