import { buildMolecularTumorBoardExternalEvidencePrompt } from "@workers/molecular-tumor-board";
import { buildDeterministicMolecularTumorBoardReport } from "@workers/molecular-tumor-board/prompts";
import { resolvePromptVersionForTask } from "@workers/molecular-tumor-board/utils";
import type {
  GroundedClaimV1,
  GroundedEvidenceBundleV1,
} from "@workers/shared/grounded-evidence";
import { describe, expect, it } from "vitest";

const bundle: GroundedEvidenceBundleV1 = {
  schemaVersion: 1,
  queries: ["EGFR resistance evidence"],
  spans: [
    {
      id: "span:1",
      text: "A cited study described a resistance mechanism.",
      startIndex: 0,
      endIndex: 47,
      sourceRefs: ["external:1234567890abcdef"],
    },
  ],
  sources: [
    {
      id: "external:1234567890abcdef",
      title: "Direct study",
      url: "https://example.org/direct-study",
    },
  ],
  counts: { searchCalls: 1, queryCount: 1, spanCount: 1, sourceCount: 1 },
};

const claims: GroundedClaimV1[] = [
  {
    id: "claim:1",
    statement: "A cited study described a resistance mechanism.",
    citedText: "A cited study described a resistance mechanism.",
    spanRefs: ["span:1"],
    sourceRefs: ["external:1234567890abcdef"],
    topic: "resistance",
  },
];

const completeSectionClaims: GroundedClaimV1[] = [
  {
    id: "claim:cell",
    statement: "A cited study described a cell-therapy program.",
    citedText: "A cited study described a cell-therapy program.",
    spanRefs: ["span:1"],
    sourceRefs: ["external:1234567890abcdef"],
    topic: "cell_therapy",
  },
  {
    id: "claim:hereditary",
    statement: "A cited guideline described germline review criteria.",
    citedText: "A cited guideline described germline review criteria.",
    spanRefs: ["span:1"],
    sourceRefs: ["external:1234567890abcdef"],
    topic: "hereditary",
  },
  {
    id: "claim:question",
    statement: "Ask whether confirmatory testing would change interpretation.",
    citedText: "Ask whether confirmatory testing would change interpretation.",
    spanRefs: ["span:1"],
    sourceRefs: ["external:1234567890abcdef"],
    topic: "care_team_question",
  },
];

const extraction = {
  tumorContext: {
    tumorType: "Lung cancer",
    histology: null,
    stageOrGrade: null,
  },
  specimen: { type: "Tissue", collectionDate: null },
  assay: { platform: "Panel" },
  biomarkers: {
    msi: null,
    tmb: null,
    pdl1: null,
    er: null,
    pr: null,
    her2: null,
    other: [],
  },
  alterations: {
    snvIndel: [{ gene: "EGFR", alteration: "exon 19 deletion" }],
    cnv: [],
    fusionRearrangement: [],
    signatures: [],
  },
  notReportedOrNotFound: ["TMB"],
  sourceGaps: ["Treatment history unavailable"],
  conflicts: [],
};

describe("grounded molecular tumor board rendering", () => {
  it("preserves v6 when grounding is off and enables v7 only when on", () => {
    expect(
      resolvePromptVersionForTask({
        ANALYSIS_REPORT_V2_MTB: "true",
        GROUNDED_EVIDENCE_V1_MTB: "false",
      } as never),
    ).toBe(6);
    expect(
      resolvePromptVersionForTask({
        ANALYSIS_REPORT_V2_MTB: "true",
        GROUNDED_EVIDENCE_V1_MTB: "true",
      } as never),
    ).toBe(7);
  });

  it("fails closed before Search when source extraction is unavailable", () => {
    expect(() =>
      buildMolecularTumorBoardExternalEvidencePrompt(null, "en"),
    ).toThrow("Structured source extraction is required");
  });

  it("requests dedicated evidence for sections that require it", () => {
    const prompt = buildMolecularTumorBoardExternalEvidencePrompt(
      extraction,
      "en",
    );

    expect(prompt).toContain(
      "cell therapy (including CAR-T, CAR-NK, and TCR-T)",
    );
    expect(prompt).toContain("hereditary or germline implications");
    expect(prompt).toContain("questions that the patient can discuss");
  });

  it("renders only provider sources and deterministic inline citations", () => {
    const report = buildDeterministicMolecularTumorBoardReport({
      language: "en",
      extraction,
      groundingStatus: "verified",
      bundle,
      claims,
    });

    expect(report).toContain(
      "A cited study described a resistance mechanism. [1]",
    );
    expect(report).toContain(
      "1. [Direct study](https://example.org/direct-study)",
    );
    expect(report.match(/https:\/\//gu)).toHaveLength(1);
  });

  it("uses record-only partial sections without fabricated references", () => {
    const report = buildDeterministicMolecularTumorBoardReport({
      language: "en",
      extraction,
      groundingStatus: "partial",
      bundle: null,
      claims: [],
    });

    expect(report).toContain("EGFR; exon 19 deletion");
    expect(report).not.toContain("Not assessed");
    expect(report).toContain("No cited external evidence was available");
    expect(report).not.toContain("https://");
  });

  it("populates cell therapy, hereditary, and next steps independently", () => {
    const report = buildDeterministicMolecularTumorBoardReport({
      language: "en",
      extraction,
      groundingStatus: "verified",
      bundle,
      claims: completeSectionClaims,
    });

    expect(report).toContain(
      "## 8. Cell Therapy Assessment\n\n- A cited study described a cell-therapy program. [1]",
    );
    expect(report).toContain(
      "## 9. Hereditary / Germline Considerations\n\n- A cited guideline described germline review criteria. [1]",
    );
    expect(report).toContain(
      "Ask whether confirmatory testing would change interpretation. [1]",
    );
    expect(report).not.toContain("Not assessed");
  });

  it("provides useful next-step questions when research has no question claim", () => {
    const report = buildDeterministicMolecularTumorBoardReport({
      language: "en",
      extraction,
      groundingStatus: "verified",
      bundle,
      claims,
    });

    expect(report).toContain(
      "Which reported molecular findings are clinically actionable",
    );
    expect(report).toContain("What additional information could address");
  });

  it("localizes deterministic partial headings and markers", () => {
    const report = buildDeterministicMolecularTumorBoardReport({
      language: "zh",
      extraction,
      groundingStatus: "partial",
      bundle: null,
      claims: [],
    });

    expect(report).not.toContain("Not assessed");
    expect(report).not.toContain("Patient bottom line");
  });
});
