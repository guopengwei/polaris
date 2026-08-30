import { describe, expect, it, vi } from "vitest";

import { recoverStaleReportPdfs } from "~/lib/services/report-pdf-recovery.server";

describe("stale report PDF recovery", () => {
  it("recovers every supported report family without requiring an open browser", async () => {
    const loadCandidates = vi.fn().mockResolvedValue([
      {
        id: "report-1",
        patientId: "patient-1",
        language: "en",
        reportType: "guideline",
      },
      {
        id: "report-2",
        patientId: "patient-2",
        language: "zh",
        reportType: "mtb",
      },
    ]);
    const enqueue = vi.fn().mockResolvedValue(true);
    const now = new Date("2026-08-25T15:00:00.000Z");

    const result = await recoverStaleReportPdfs({} as Env, {
      now,
      dependencies: { loadCandidates, enqueue },
    });

    expect(loadCandidates).toHaveBeenCalledWith(
      expect.anything(),
      new Date("2026-08-25T14:59:30.000Z"),
    );
    expect(enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        reportType: "guideline",
        reportId: "report-1",
        patientId: "patient-1",
        language: "en",
      }),
    );
    expect(enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        reportType: "mtb",
        reportId: "report-2",
        patientId: "patient-2",
        language: "zh",
      }),
    );
    expect(result).toEqual({ scanned: 2, enqueued: 2, failed: 0 });
  });
});
