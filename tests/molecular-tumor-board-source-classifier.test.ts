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
