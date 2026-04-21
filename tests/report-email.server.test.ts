import { describe, expect, it } from "vitest";

import {
  buildReportEmailHtml,
  buildReportEmailSubject,
  buildReportEmailText,
  getReportEmailLabel,
} from "~/lib/services/report-email.server";

describe("report email localization", () => {
  it("uses existing locale dictionaries for report email copy", () => {
    expect(getReportEmailLabel("patient-education", "es")).toBe(
      "Informe de educación para el paciente",
    );
    expect(buildReportEmailSubject("guideline", "es")).toBe(
      "Informe de análisis de guías de Polaris",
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

    expect(html).toContain("Referencia");
    expect(html).toContain("report-123");
    expect(html).toContain("https://polaris.dpath.ai");
    expect(text).toContain("Referencia: report-123");
    expect(text).toContain("https://polaris.dpath.ai");
  });
});
