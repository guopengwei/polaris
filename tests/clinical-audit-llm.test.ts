import { performGuidelineAnalysis } from "@workers/guideline/shared";
import { assessMolecularTumorBoardReportQuality } from "@workers/molecular-tumor-board/quality";
import {
  buildPatientEducationPrompt,
  processPatientEducation,
} from "@workers/pro-reports/patient-education";
import { buildDeidentifiedResearchBrief } from "@workers/shared/grounded-evidence";
import { describe, expect, it, vi } from "vitest";
import { buildEvidencePacket } from "~/lib/analysis-report/prompt-contract";
import { MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS } from "~/lib/clinical/medication-reconciliation";

vi.mock("~/lib/guidelines/nccn-data.server", () => ({
  resolveGuidelinePromptContext: vi.fn(() => "Supplied guideline"),
}));

// Regressions for the clinical pipeline audit.
describe("clinical pipeline review probes", () => {
  it("preserves negation in external research briefs", () => {
    expect(
      buildDeidentifiedResearchBrief({
        diagnosis: "No evidence of lung adenocarcinoma",
      }),
    ).not.toBe(
      buildDeidentifiedResearchBrief({ diagnosis: "lung adenocarcinoma" }),
    );
  });

  it("preserves exact variants and quantitative biomarker results", () => {
    expect(
      buildDeidentifiedResearchBrief({
        tumorType: "lung adenocarcinoma",
        biomarker: "KRAS G12C",
        pdl1: "90%",
        tmb: "30 mut/Mb",
      }),
    ).not.toBe(
      buildDeidentifiedResearchBrief({
        tumorType: "lung adenocarcinoma",
        biomarker: "KRAS G12D",
        pdl1: "0%",
        tmb: "2 mut/Mb",
      }),
    );
  });

  it("retains prerequisite analysis beyond the former 16k source cap", () => {
    const packet = buildEvidencePacket({
      engine: "second_opinion",
      maxChars: 100_000,
      sources: [
        {
          type: "patient",
          safeTitle: "Governed patient snapshot",
          content: `${"a".repeat(16_000)}\n\nCURRENT_GUIDELINE_ANALYSIS`,
        },
        {
          type: "guideline",
          safeTitle: "Guideline evidence",
          content: "Guideline text",
        },
      ],
    });
    expect(packet.truncated).toBe(false);
    expect(packet.text).toContain("CURRENT_GUIDELINE_ANALYSIS");
    expect(packet.text).not.toMatch(/truncated|incomplete|omitted/i);
  });

  it("rejects unsupported scalar claims and invented guideline sections", async () => {
    const payload = {
      diagnosis: {
        oneLineSummary: "A diagnosis not supported by this fixture.",
        tnmStaging: null,
        molecularProfile: [],
        criticalDataGaps: [],
      },
      treatmentStrategy: {
        decisionTree: [],
        visualTimeline: [],
        clinicalTrialKeywords: [],
      },
      toxicityManagement: { sideEffectMatrix: [], prehabilitationPlan: [] },
      holisticCare: {
        nutritionalStrategy: {
          dietaryApproach: "An unsupported dietary prescription.",
          specificRecommendations: [],
          supplementInteractions: [],
        },
        psychosocial: {
          heritableRiskAnalysis: "No family history information available.",
          familialPattern: "likely_sporadic",
          caregiverGuidance: "An unsupported caregiver claim.",
        },
      },
      questionsForDoctor: [],
      overallAssessment: "compliant",
      complianceScore: 100,
      executiveSummary: "The care plan is fully compliant.",
      evidenceAssessment: {
        findings: [
          {
            statement: "The source requires review.",
            priority: "standard",
            certainty: "moderate",
            evidenceRefs: ["patient:1", "guideline:1"],
            guidelineSections: ["INVENTED SECTION"],
            scoreRationale: "Supported by sources.",
            reportPaths: [],
          },
        ],
        scoreRationale: {
          explanation: "The source requires review.",
          evidenceRefs: ["patient:1", "guideline:1"],
          guidelineSections: ["INVENTED SECTION"],
        },
      },
    };
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify(payload),
    }));
    await expect(
      performGuidelineAnalysis(
        { models: { generateContent } } as never,
        "No diagnosis established.",
        "Example",
        "# Actual section\nNo treatment conclusion.",
        { warn: vi.fn() } as never,
        "en",
        { promptVersion: 2 },
      ),
    ).rejects.toThrow();
  });

  it("rejects model-authored references without provider validation", () => {
    const sections = [
      "Patient-Friendly Bottom Line",
      "What We Read In Your Reports (Facts Only)",
      "Key Takeaways",
      "Variant-by-Variant Interpretation",
      "Pathways and Tumor Biology",
      "Treatment Implications",
      "Immunotherapy Assessment",
      "Cell Therapy Assessment",
      "Hereditary / Germline Considerations",
      "Clinical Trials",
      "Suggested Next Steps + Questions for Your Care Team",
      "Missing Data / Uncertainty",
    ];
    const markdown =
      sections
        .map(
          (heading, index) =>
            `## ${index + 1}. ${heading}\n\n${"unsupported ".repeat(100)}[1][2][3][4][5][6][7][8]`,
        )
        .join("\n\n") +
      "\n\n## 13. References\n\n" +
      Array.from(
        { length: 8 },
        (_, index) =>
          `${index + 1}. Fabricated source https://nonexistent.invalid/paper-${index}`,
      ).join("\n");
    expect(
      assessMolecularTumorBoardReportQuality({
        reportMarkdown: markdown,
        promptVersion: 6,
      }).isValid,
    ).toBe(false);
  });

  it("rejects arbitrary unsupported patient-education Markdown", async () => {
    const markdown =
      "# Medications\n\nTake invented-drug 500 mg daily.\n\nCall for urgent help if";
    await expect(
      processPatientEducation({
        patientContext: {
          summary: "No reconciled current medications available.",
        },
        language: "en",
        generateContent: async () => markdown,
      }),
    ).rejects.toThrow();
    expect(buildPatientEducationPrompt({}, "en")).toContain(
      MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS,
    );
    expect(buildPatientEducationPrompt({}, "en")).not.toContain(
      "how to take them",
    );
  });
});
