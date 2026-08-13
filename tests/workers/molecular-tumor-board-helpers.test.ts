import { buildMolecularTumorBoardExtractionPrompt } from "@workers/molecular-tumor-board/prompts";
import { assessMolecularTumorBoardReportQuality } from "@workers/molecular-tumor-board/quality";
import { describe, expect, it } from "vitest";

const pathologyReport = {
  documentId: "pathology-doc",
  documentInsightId: "pathology-insight",
  sourceJobId: "pathology-insight",
  title: "Pathology",
  documentType: "pathology",
  uploadedAt: null,
  updatedAt: null,
  extractedText: "Pathology OCR text with diagnosis and specimen details.",
};

const genomicsReport = {
  documentId: "genomics-doc",
  documentInsightId: "genomics-insight",
  sourceJobId: "genomics-insight",
  title: "Genomics",
  documentType: "genomics",
  uploadedAt: null,
  updatedAt: null,
  extractedText: "Genomics OCR text with EGFR exon 19 deletion and TMB.",
};

describe("molecular tumor board helper modules", () => {
  it("builds extraction prompts with source OCR and language guidance", () => {
    const prompt = buildMolecularTumorBoardExtractionPrompt({
      language: "zh",
      pathologyReport,
      genomicsReport,
    });

    expect(prompt).toContain("Return STRICT JSON only");
    expect(prompt).toContain("<PATHOLOGY_REPORT>");
    expect(prompt).toContain(pathologyReport.extractedText);
    expect(prompt).toContain("<GENOMICS_REPORT>");
    expect(prompt).toContain(genomicsReport.extractedText);
    expect(prompt).toContain("Keep genes, variants, therapies, and trial IDs");
  });

  it("reports missing and shallow sections in quality assessment", () => {
    const quality = assessMolecularTumorBoardReportQuality({
      promptVersion: 5,
      reportMarkdown: [
        "## 1. Patient-Friendly Bottom Line",
        "Too short.",
        "",
        "## 13. References",
        "1. Example source. https://example.test",
      ].join("\n"),
    });

    expect(quality.isValid).toBe(false);
    expect(quality.sectionCoverage.missingKeys).toContain("case-facts");
    expect(quality.sectionCoverage.underDepthKeys).toContain(
      "patient-bottom-line",
    );
    expect(quality.referenceCount).toBe(1);
  });

  it("rejects unresolved citations and references without direct URLs", () => {
    const quality = assessMolecularTumorBoardReportQuality({
      promptVersion: 6,
      reportMarkdown: [
        "## 1. Patient-Friendly Bottom Line",
        "A grounded claim is asserted here [2].",
        "",
        "## 13. References",
        "1. Example source without a URL.",
      ].join("\n"),
    });

    expect(quality.isValid).toBe(false);
    expect(quality.unresolvedCitationCount).toBe(1);
    expect(quality.invalidReferenceUrlCount).toBe(1);
  });
});
