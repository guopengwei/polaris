import { describe, expect, it, vi } from "vitest";
import { reconcileTerminalJobStates } from "../scripts/jobs/terminal-state-operations.mjs";

describe("terminal job-state reconciliation", () => {
  it("reports candidates without writing by default", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([
        { job_id: "job-1", job_type: "analysis", result_id: "result-1" },
      ]);

    const report = await reconcileTerminalJobStates({ db: { query } });

    expect(query).toHaveBeenCalledOnce();
    expect(query.mock.calls[0]?.[0]).toContain("second_opinion_reports");
    expect(report).toEqual({
      mode: "dry-run",
      candidates: [
        { jobId: "job-1", jobType: "analysis", resultId: "result-1" },
      ],
      findings: [
        {
          kind: "owner_completed_family_active",
          worker: "guideline",
          jobId: "job-1",
          jobType: "analysis",
          resultId: "result-1",
          paymentStatus: null,
          actionable: true,
        },
      ],
      reconciled: 0,
    });
  });

  it("uses a guarded update for an approved write", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([
        { job_id: "job-1", job_type: "analysis", result_id: "result-1" },
      ])
      .mockResolvedValueOnce([{ id: "job-1" }]);

    const report = await reconcileTerminalJobStates({
      db: { query },
      write: true,
      now: new Date("2026-08-30T10:00:00.000Z"),
    });

    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[1]?.[0]).toContain(
      "AND status IN ('queued', 'processing', 'failed')",
    );
    expect(query.mock.calls[1]?.[0]).toContain("type = 'second-opinion'");
    expect(query.mock.calls[1]?.[0]).toContain("second_opinion_reports");
    expect(query.mock.calls[1]?.[0]).toContain("r.status = 'completed'");
    expect(report.reconciled).toBe(1);
  });
});
