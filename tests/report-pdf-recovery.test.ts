import { describe, expect, it, vi } from "vitest";

import { recoverStaleGuidelinePdfs } from "~/lib/services/report-pdf-recovery.server";

describe("stale guideline PDF recovery", () => {
  it("enqueues stale completed reports without requiring an open browser", async () => {
    const loadCandidates = vi.fn().mockResolvedValue([
      {
        id: "report-1",
        patientId: "patient-1",
        language: "en",
      },
    ]);
    const enqueue = vi.fn().mockResolvedValue(true);
    const now = new Date("2026-08-25T15:00:00.000Z");

    const result = await recoverStaleGuidelinePdfs({} as Env, {
      now,
      dependencies: { loadCandidates, enqueue },
    });

    expect(loadCandidates).toHaveBeenCalledWith(
      expect.anything(),
      new Date("2026-08-25T14:58:00.000Z"),
    );
    expect(enqueue).toHaveBeenCalledWith(
      expect.objectContaining({
        reportType: "guideline",
        reportId: "report-1",
        patientId: "patient-1",
        language: "en",
      }),
    );
    expect(result).toEqual({ scanned: 1, enqueued: 1, failed: 0 });
  });
});
