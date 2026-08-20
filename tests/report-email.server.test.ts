import { describe, expect, it } from "vitest";

import {
  buildReportEmailHtml,
  buildReportEmailSubject,
  buildReportEmailText,
  getReportEmailLabel,
} from "~/lib/services/report-email.server";

describe("report email localization", () => {
  it("uses released English copy and identifies an unavailable preference", () => {
    expect(getReportEmailLabel("patient-education", "es")).toBe(
      "Patient Education Report",
    );
    expect(buildReportEmailSubject("guideline", "es")).toBe(
      "Polaris Guideline Analysis Report",
    );

    const html = buildReportEmailHtml({
      reportType: "guideline",
      reportId: "report-123",
      language: "es",
    });
    const text = buildReportEmailText({
      reportType: "guideline",
      reportId: "report-123",
      language: "es",
    });

    expect(html).toContain("Reference");
    expect(html).toContain("saved language preference is Español");
    expect(html).toContain("report-123");
    expect(html).toContain("https://polaris.dpath.ai");
    expect(text).toContain("Reference: report-123");
    expect(text).toContain("This message is in English");
    expect(text).toContain("https://polaris.dpath.ai");
  });
});
