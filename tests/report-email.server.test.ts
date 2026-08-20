import { describe, expect, it } from "vitest";

import { es } from "~/lib/i18n/locales/es";
import {
  buildReportEmailHtml,
  buildReportEmailSubject,
  buildReportEmailText,
  getReportEmailLabel,
} from "~/lib/services/report-email.server";

describe("report email localization", () => {
  it("uses released localized report copy", () => {
    expect(getReportEmailLabel("patient-education", "es")).toBe(
      es.dashboard.explore.patientEducation,
    );
    expect(buildReportEmailSubject("guideline", "es")).toBe(
      es.dashboard.guidelines.printHeader.title,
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

    expect(html).toContain(es.common.reports.fields.reference);
    expect(html).toContain("report-123");
    expect(html).toContain("https://polaris.dpath.ai");
    expect(text).toContain(`${es.common.reports.fields.reference}: report-123`);
    expect(text).not.toContain("This message is in English");
    expect(text).toContain("https://polaris.dpath.ai");
  });
});
