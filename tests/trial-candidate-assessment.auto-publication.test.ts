import { describe, expect, it, vi } from "vitest";

import { publishCurrentAssessmentAfterTrialMatching } from "~/lib/services/trial-candidate-assessment-auto-publication.server";

describe("trial candidate assessment auto-publication", () => {
  const runtime = {
    environment: "staging",
    v2Flag: "false",
    v3Flag: "false",
    v4Flag: "true",
  } as const;

  it("publishes one deterministic v4 successor after a normal matching run", async () => {
    const exists = vi.fn().mockResolvedValue(false);
    const generateAndAssess = vi.fn().mockResolvedValue(undefined);

    const result = await publishCurrentAssessmentAfterTrialMatching(
      {
        jobId: "job-1",
        patientId: "patient-1",
        snapshotId: "snapshot-1",
        createdAt: new Date("2026-08-23T01:08:22.000Z"),
        runtime,
      },
      { exists, generateAndAssess },
    );

    expect(result).toEqual({
      status: "published",
      assessmentId: "trial-matching:job-1:assessment-v4-eligibility",
    });
    expect(generateAndAssess).toHaveBeenCalledWith({
      assessmentId: "trial-matching:job-1:assessment-v4-eligibility",
      patientId: "patient-1",
      expectedSnapshotId: "snapshot-1",
      createdAt: new Date("2026-08-23T01:08:22.000Z"),
      runtime,
    });
  });

  it("is idempotent when a queue retry sees the published assessment", async () => {
    const exists = vi.fn().mockResolvedValue(true);
    const generateAndAssess = vi.fn();

    const result = await publishCurrentAssessmentAfterTrialMatching(
      {
        jobId: "job-1",
        patientId: "patient-1",
        snapshotId: "snapshot-1",
        createdAt: new Date("2026-08-23T01:08:22.000Z"),
        runtime,
      },
      { exists, generateAndAssess },
    );

    expect(result.status).toBe("already-published");
    expect(generateAndAssess).not.toHaveBeenCalled();
  });

  it("publishes the staging v5 assessment without a v4 successor suffix", async () => {
    const exists = vi.fn().mockResolvedValue(false);
    const generateAndAssess = vi.fn().mockResolvedValue(undefined);
    const v5Runtime = {
      ...runtime,
      v4Flag: "false",
      v5Flag: "true",
    } as const;

    const result = await publishCurrentAssessmentAfterTrialMatching(
      {
        jobId: "job-v5",
        patientId: "patient-1",
        snapshotId: "snapshot-1",
        createdAt: new Date("2026-08-23T01:08:22.000Z"),
        runtime: v5Runtime,
      },
      { exists, generateAndAssess },
    );

    expect(result).toEqual({
      status: "published",
      assessmentId: "trial-matching:job-v5:assessment-v5",
    });
    expect(generateAndAssess).toHaveBeenCalledWith(
      expect.objectContaining({
        assessmentId: "trial-matching:job-v5:assessment-v5",
        runtime: v5Runtime,
      }),
    );
  });

  it("does not publish outside staging v4 or v5", async () => {
    const exists = vi.fn();
    const generateAndAssess = vi.fn();

    const result = await publishCurrentAssessmentAfterTrialMatching(
      {
        jobId: "job-1",
        patientId: "patient-1",
        snapshotId: "snapshot-1",
        createdAt: new Date("2026-08-23T01:08:22.000Z"),
        runtime: { ...runtime, environment: "production", v4Flag: "false" },
      },
      { exists, generateAndAssess },
    );

    expect(result.status).toBe("disabled");
    expect(exists).not.toHaveBeenCalled();
    expect(generateAndAssess).not.toHaveBeenCalled();
  });
});
