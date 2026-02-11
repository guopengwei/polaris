import { describe, expect, it } from "vitest";

import {
  buildMolecularTumorBoardReportTabs,
  findMolecularTumorBoardTabMarkdown,
  type MolecularTumorBoardSectionsCopy,
  type MolecularTumorBoardSectionsShortCopy,
  resolveMolecularTumorBoardInitialSection,
} from "~/lib/services/molecular-tumor-board-report-sections";

const sectionsCopy: MolecularTumorBoardSectionsCopy = {
  executive: "Executive Clinical Summary",
  variants: "Variant Analysis",
  pathway: "Pathway Analysis",
  therapeutic: "Therapeutic Implications",
  immunotherapy: "Immunotherapy Assessment",
  cellTherapy: "Cell Therapy Assessment",
  hereditary: "Hereditary Cancer Risk",
  references: "References",
  patientBottomLine: "Patient-Friendly Bottom Line",
  caseFacts: "What We Read In Your Reports (Facts Only)",
  keyTakeaways: "Key Takeaways",
  variantInterpretation: "Variant-by-Variant Interpretation",
  trials: "Clinical Trials",
  nextSteps: "Suggested Next Steps",
  uncertainty: "Missing Data / Uncertainty",
};

const sectionsShortCopy: MolecularTumorBoardSectionsShortCopy = {
  executive: "Summary",
  variants: "Variants",
  pathway: "Pathways",
  therapeutic: "Therapy",
  immunotherapy: "IO",
  cellTherapy: "Cell",
  hereditary: "Hereditary",
  references: "Refs",
  patientBottomLine: "Bottom line",
  caseFacts: "Facts",
  keyTakeaways: "Takeaways",
  variantInterpretation: "Variant details",
  trials: "Trials",
  nextSteps: "Next steps",
  uncertainty: "Uncertainty",
};

describe("molecular tumor board report section mapping", () => {
  it("maps prompt v5 sections in order with short labels", () => {
    const markdown = `## 1. Patient-Friendly Bottom Line
Patient summary.

## 2. What We Read In Your Reports (Facts Only)
Facts.

## 3. Key Takeaways (What matters most right now)
Takeaways.

## 4. Variant-by-Variant Interpretation (Per Alteration)
Variant details.

## 5. Pathways and Tumor Biology
Pathway notes.

## 6. Treatment Implications
Therapy notes.

## 7. Immunotherapy Assessment
IO notes.

## 8. Cell Therapy Assessment
Cell notes.

## 9. Hereditary / Germline Considerations
Hereditary notes.

## 10. Clinical Trials
Trial notes.

## 11. Suggested Next Steps + Questions for Your Care Team
Next steps.

## 12. Missing Data / Uncertainty
Uncertainty notes.

## 13. References
1. Source one https://example.org`;

    const tabs = buildMolecularTumorBoardReportTabs({
      reportMarkdown: markdown,
      sections: sectionsCopy,
      sectionsShort: sectionsShortCopy,
    });

    expect(tabs.map((tab) => tab.value)).toEqual([
      "patient-bottom-line",
      "case-facts",
      "takeaways",
      "variant-interpretation",
      "pathway-analysis",
      "therapeutic",
      "immunotherapy",
      "cell-therapy",
      "hereditary",
      "trials",
      "next-steps",
      "uncertainty",
      "references",
    ]);
    expect(tabs[0]?.shortLabel).toBe("Bottom line");
    expect(tabs[12]?.shortLabel).toBe("Refs");
  });

  it("maps prompt v4 numbered sections", () => {
    const markdown = `## 1. Executive Clinical Summary
Summary body.

## 2. Variant Analysis & Biological Significance
Variant body.

## 3. Pathway Analysis
Pathway body.

## 4. Therapeutic Implications
Therapy body.

## 5. Immunotherapy Assessment
IO body.

## 6. Cell Therapy Assessment
Cell body.

## 7. Hereditary Cancer Risk
Hereditary body.

## 8. References
1. Ref https://example.org`;

    const tabs = buildMolecularTumorBoardReportTabs({
      reportMarkdown: markdown,
      sections: sectionsCopy,
      sectionsShort: sectionsShortCopy,
    });

    expect(tabs.map((tab) => tab.value)).toEqual([
      "executive",
      "variants",
      "pathway-analysis",
      "therapeutic",
      "immunotherapy",
      "cell-therapy",
      "hereditary",
      "references",
    ]);
    expect(tabs[0]?.shortLabel).toBe("Summary");
  });

  it("falls back to generic sections when headings are unknown", () => {
    const markdown = `## Alpha
A

## Beta
B

## Gamma
C`;

    const tabs = buildMolecularTumorBoardReportTabs({
      reportMarkdown: markdown,
      sections: sectionsCopy,
      sectionsShort: sectionsShortCopy,
    });

    expect(tabs.map((tab) => tab.value)).toEqual([
      "section-alpha",
      "section-beta",
      "section-gamma",
    ]);
    expect(tabs[0]?.label).toBe("Alpha");
    expect(tabs[0]?.shortLabel).toBe("Alpha");
  });

  it("keeps unknown headings in order and deduplicates section ids", () => {
    const markdown = `## Extra Findings
A

## Extra Findings
B

## References
1. Ref https://example.org`;

    const tabs = buildMolecularTumorBoardReportTabs({
      reportMarkdown: markdown,
      sections: sectionsCopy,
      sectionsShort: sectionsShortCopy,
    });

    expect(tabs.map((tab) => tab.value)).toEqual([
      "section-extra-findings",
      "section-extra-findings-2",
      "references",
    ]);
    expect(tabs.map((tab) => tab.label)).toEqual([
      "Extra Findings",
      "Extra Findings",
      "References",
    ]);
  });

  it("resolves initial section and tab markdown reliably", () => {
    const tabs = buildMolecularTumorBoardReportTabs({
      reportMarkdown:
        "## 1. Patient-Friendly Bottom Line\nOne\n\n## 13. References\n1. Ref",
      sections: sectionsCopy,
      sectionsShort: sectionsShortCopy,
    });

    const validParam = resolveMolecularTumorBoardInitialSection({
      reportTabs: tabs,
      sectionParam: "references",
    });
    const invalidParam = resolveMolecularTumorBoardInitialSection({
      reportTabs: tabs,
      sectionParam: "does-not-exist",
    });

    expect(validParam).toBe("references");
    expect(invalidParam).toBe("patient-bottom-line");

    expect(
      findMolecularTumorBoardTabMarkdown(tabs, [
        "variant-interpretation",
        "references",
      ]),
    ).toContain("Ref");
    expect(findMolecularTumorBoardTabMarkdown(tabs, ["trials"])).toBeNull();
  });
});
