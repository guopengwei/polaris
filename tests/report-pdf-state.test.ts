import { describe, expect, it } from "vitest";
import {
  resolveReportPdfState,
  shouldPollReportPdfState,
} from "~/lib/report-pdf/state";

describe("report PDF artifact state", () => {
  it("does not treat an unfinished analysis as PDF generation", () => {
    expect(
      resolveReportPdfState({
        reportStatus: "processing",
        pdfKey: null,
      }),
    ).toBe("not_requested");
  });

  it("treats a completed report without a key as a separate generating artifact", () => {
    const state = resolveReportPdfState({
      reportStatus: "completed",
      pdfKey: null,
    });

    expect(state).toBe("generating");
    expect(shouldPollReportPdfState(state)).toBe(true);
  });

  it("keeps ready, failed, and missing states independent from analysis status", () => {
    expect(
      resolveReportPdfState({
        reportStatus: "processing",
        pdfKey: "reports/patient/report.pdf",
      }),
    ).toBe("ready");
    expect(
      resolveReportPdfState({
        reportStatus: "completed",
        pdfKey: "failed",
      }),
    ).toBe("failed");
    expect(
      resolveReportPdfState({
        exists: false,
        reportStatus: "completed",
        pdfKey: null,
      }),
    ).toBe("missing");
  });
});
