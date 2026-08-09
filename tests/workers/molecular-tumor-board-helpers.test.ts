import { buildMolecularTumorBoardExtractionPrompt } from "@workers/molecular-tumor-board/prompts";
import {
  assessMolecularTumorBoardReportQuality,
  ensureMolecularTumorBoardReportQuality,
  MOLECULAR_TUMOR_BOARD_QUALITY_REJECTED,
} from "@workers/molecular-tumor-board/quality";
import { describe, expect, it, vi } from "vitest";

const pathologyReport = {
  documentId: "pathology-doc",
  documentInsightId: "pathology-insight",
  sourceJobId: "pathology-insight",
  documentVersion: 1,
  documentChecksum: "document-checksum",
  contentChecksum: "content-checksum",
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
  documentVersion: 1,
  documentChecksum: "document-checksum",
  contentChecksum: "content-checksum",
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

  it("rejects a report when regeneration remains below release quality", async () => {
    const logger = { warn: vi.fn() };
    const metrics = { record: vi.fn() };

    await expect(
      ensureMolecularTumorBoardReportQuality({
        taskId: "task-1",
        language: "en",
        promptVersion: 5,
        originalPrompt: "Generate a report",
        initialReport: "## 1. Patient-Friendly Bottom Line\nShort.",
        generateReport: vi
          .fn()
          .mockResolvedValue(
            "## 1. Patient-Friendly Bottom Line\nStill short.",
          ),
        logger,
        metrics: metrics as never,
        requestId: "request-1",
      }),
    ).rejects.toThrow(MOLECULAR_TUMOR_BOARD_QUALITY_REJECTED);
    expect(metrics.record).toHaveBeenCalled();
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
});
