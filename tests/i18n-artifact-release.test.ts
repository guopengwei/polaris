import { describe, expect, it } from "vitest";
import { legalDocuments as frenchLegalDocuments } from "~/lib/i18n/legal-documents/fr";
import { loadLegalDocuments } from "~/lib/i18n/legal-documents-loader";
import { ar } from "~/lib/i18n/locales/ar";
import { es } from "~/lib/i18n/locales/es";
import { buildReportEmailHtml } from "~/lib/services/report-email.server";
import { labelOriginalArtifact } from "../workers/pdf/data-loaders";
import { resolvePdfLocalization } from "../workers/pdf/utils/localization";

describe("released locale enforcement for artifacts", () => {
  it("loads a released RTL PDF dictionary", () => {
    const localization = resolvePdfLocalization("ar");

    expect(localization).toMatchObject({
      requestedLanguage: "ar",
      language: "ar",
      fallbackReason: null,
      direction: "rtl",
      languageName: "العربية",
    });
    expect(localization.dictionary).toBe(ar);
  });

  it("renders report email wrapper copy in the released locale", () => {
    const html = buildReportEmailHtml({
      reportType: "guideline",
      reportId: "report-1",
      language: "es",
    });

    expect(html).toContain(es.dashboard.guidelines.printHeader.title);
    expect(html).not.toContain("This message is in English");
  });

  it("loads released localized legal copy", async () => {
    await expect(loadLegalDocuments("fr")).resolves.toBe(frenchLegalDocuments);
  });

  it("labels an untranslated original report body in a fallback PDF", () => {
    const loaded = labelOriginalArtifact({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      language: "en",
      requestedLanguage: "ar",
      fallbackReason: "locale_not_released",
      title: "Report",
      markdown: "# Original body",
    });

    expect(loaded.markdown).toContain("العربية was requested");
    expect(loaded.markdown).toContain("has not been translated");
    expect(loaded.markdown).toContain("# Original body");
  });
});
