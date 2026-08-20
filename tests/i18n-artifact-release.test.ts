import { describe, expect, it } from "vitest";
import { legalDocuments as englishLegalDocuments } from "~/lib/i18n/legal-documents/en";
import { loadLegalDocuments } from "~/lib/i18n/legal-documents-loader";
import { en } from "~/lib/i18n/locales/en";
import { buildReportEmailHtml } from "~/lib/services/report-email.server";
import { labelOriginalArtifact } from "../workers/pdf/data-loaders";
import { resolvePdfLocalization } from "../workers/pdf/utils/localization";

describe("released locale enforcement for artifacts", () => {
  it("keeps requested PDF language provenance without loading a pending dictionary", () => {
    const localization = resolvePdfLocalization("ar");

    expect(localization).toMatchObject({
      requestedLanguage: "ar",
      language: "en",
      fallbackReason: "locale_not_released",
      direction: "ltr",
      languageName: "English",
    });
    expect(localization.dictionary).toBe(en);
  });

  it("adds an explicit availability notice to English fallback report email", () => {
    const html = buildReportEmailHtml({
      reportType: "guideline",
      reportId: "report-1",
      language: "es",
    });

    expect(html).toContain("saved language preference is Español");
    expect(html).toContain("This message is in English");
  });

  it("does not silently load pending legal copy", async () => {
    await expect(loadLegalDocuments("fr")).resolves.toBe(englishLegalDocuments);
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
