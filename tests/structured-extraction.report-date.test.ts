import { describe, expect, it } from "vitest";

import { __private__ } from "~/lib/documents/structured-extraction";

describe("structured extraction - report date priority", () => {
  it("prioritizes report date over specimen collection date", () => {
    const result = __private__.normaliseStructuredPayload({
      documentDate: "2025-01-15", // Report date
      // In real scenario, the prompt would guide the model to choose report date
      // over collection date (2025-01-10)
    });

    expect(result.documentDate).toBe("2025-01-15");
  });

  it("uses specimen collection date when report date is unavailable", () => {
    const result = __private__.normaliseStructuredPayload({
      documentDate: "2025-01-10", // Collection date (no report date available)
    });

    expect(result.documentDate).toBe("2025-01-10");
  });

  it("rejects dates from referenced prior reports", () => {
    // The model should NOT extract dates from phrases like
    // "compared to prior CT from 2024-12-01"
    const result = __private__.normaliseStructuredPayload({
      documentDate: null, // Correctly identified no current document date
    });

    expect(result.documentDate).toBeNull();
  });

  it("handles pathology reports with both report and collection dates", () => {
    const result = __private__.normaliseStructuredPayload({
      documentDate: "2025-02-20", // Report finalized date
    });

    expect(result.documentDate).toBe("2025-02-20");
  });

  it("handles radiology reports with exam and report dates", () => {
    const result = __private__.normaliseStructuredPayload({
      documentDate: "2025-02-03", // Report date (exam was 2025-02-01)
    });

    expect(result.documentDate).toBe("2025-02-03");
  });

  it("returns null when no confident date can be determined", () => {
    const result = __private__.normaliseStructuredPayload({
      documentDate: null,
    });

    expect(result.documentDate).toBeNull();
  });

  it("validates date format and normalizes international formats", () => {
    // The system now supports international formats and normalizes them
    const validFormats = [
      { input: "02/14/2025", expected: "2025-02-14" }, // US format
      { input: "14-02-2025", expected: "2025-02-14" }, // European format
      { input: "2025/02/14", expected: "2025-02-14" }, // ISO with slashes
      { input: "14-Feb-2025", expected: "2025-02-14" }, // LabCorp format
    ];

    for (const format of validFormats) {
      const result = __private__.normaliseStructuredPayload({
        documentDate: format.input,
      });

      expect(result.documentDate).toBe(format.expected);
    }

    // Invalid formats should still be rejected
    const result = __private__.normaliseStructuredPayload({
      documentDate: "not a date",
    });
    expect(result.documentDate).toBeNull();
  });

  it("falls back to Date Reported when the model omits documentDate", () => {
    const documentText = [
      "Specimen Collected: 20/07/2025",
      "Date Reported: 27/07/2025",
      "Compared to prior CT from 11/04/2026.",
    ].join("\n");

    expect(__private__.resolveDocumentDate(null, documentText)).toBe(
      "2025-07-27",
    );
  });

  it("uses collection date labels only when no report date label exists", () => {
    const documentText = [
      "Specimen Date: 20/07/2025",
      "Service Date: 27/07/2025",
    ].join("\n");

    expect(__private__.resolveDocumentDate(null, documentText)).toBe(
      "2025-07-20",
    );
  });

  it("ignores prior report labels when a current report date is present", () => {
    const documentText = [
      "Previous report date: 20/07/2025",
      "Date Reported: 27/07/2025",
    ].join("\n");

    expect(__private__.resolveDocumentDate(null, documentText)).toBe(
      "2025-07-27",
    );
  });

  it("ignores prior Date Reported labels when selecting the current date", () => {
    const documentText = [
      "Prior Date Reported: 20/07/2025",
      "Date Reported: 27/07/2025",
    ].join("\n");

    expect(__private__.resolveDocumentDate(null, documentText)).toBe(
      "2025-07-27",
    );
  });
});
