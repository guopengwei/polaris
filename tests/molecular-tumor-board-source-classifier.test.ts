import { describe, expect, it } from "vitest";

import { classifyMolecularTumorBoardSource } from "~/lib/services/molecular-tumor-board-source-classifier";

describe("molecular tumor board source classifier", () => {
  it("does not mistake the end of findings for the NGS acronym", () => {
    expect(
      classifyMolecularTumorBoardSource({
        title: "Pathology Findings",
        documentType: "Medical Record",
        extractedText: "Biopsy findings are documented.",
      }),
    ).toEqual({ pathology: "metadata", genomics: null });
  });

  it("preserves content terms recognized by worker validation", () => {
    expect(
      classifyMolecularTumorBoardSource({
        title: "Uploaded report.pdf",
        documentType: "Medical Record",
        extractedText:
          "Immunohistochemistry supports carcinoma. Copy number variant and fusion sequencing are reported.",
      }),
    ).toEqual({ pathology: "content", genomics: "content" });
  });
});

it("does not treat a microbiologist signature as a pathology report", () => {
  expect(
    classifyMolecularTumorBoardSource({
      title: "Urine culture",
      documentType: "laboratory",
      extractedText:
        "Urine culture: mixed growth.\nConsultant Pathologist: Consultant Medical Microbiologist",
    }).pathology,
  ).toBeNull();
});
it("does not treat a generic mutation heading with serum markers as genomics", () => {
  expect(
    classifyMolecularTumorBoardSource({
      title: "Clinical summary",
      documentType: "summary",
      extractedText:
        "### Biomarkers and Mutation Profiling\n* Alpha-fetoprotein (AFP): 151.9 ng/mL (Elevated)",
    }).genomics,
  ).toBeNull();
});
it("retains a reported negative genomic assay under the summary heading", () => {
  expect(
    classifyMolecularTumorBoardSource({
      title: "Clinical summary",
      documentType: "summary",
      extractedText:
        "### Biomarkers and Mutation Profiling\nNGS panel: no pathogenic variants detected.",
    }).genomics,
  ).toBe("content");
});
