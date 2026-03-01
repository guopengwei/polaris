import { composeGuidelineMarkdown } from "@workers/pdf/utils/guideline-markdown";
import { describe, expect, it } from "vitest";

describe("guideline markdown composition", () => {
  it("formats structured analysis JSON into sectioned markdown", () => {
    const markdown = composeGuidelineMarkdown({
      summary: "Patient-friendly opening summary.",
      analysis: JSON.stringify({
        diagnosis: {
          oneLineSummary: "Diagnosis summary",
          tnmStaging: {
            tumor: {
              description: "Tumor description",
              visualImplication: "Visual implication",
            },
            nodes: {
              description: "Nodes description",
              prognosticImplication: "Node prognosis",
            },
            metastasis: { description: "Metastasis description" },
            clinicalStage: "Stage IV",
            stageExplanation: "Stage explanation",
          },
          molecularProfile: [
            {
              biomarker: "KRAS G12D",
              result: "Detected",
              significance: "Potential clinical trial target",
              markerType: "both",
            },
          ],
          criticalDataGaps: [
            {
              missingTest: "Performance status",
              rationale: "Needed to choose treatment intensity.",
              urgency: "high",
            },
          ],
        },
        treatmentStrategy: {
          decisionTree: [
            {
              pathName: "Path A",
              protocol: ["Gemcitabine", "Abraxane"],
              mechanism: "Cytotoxic combination",
              evidenceLevel: "Category 1",
              nccnCategory: "1",
              contraindicationWarnings: ["Adjust for frailty"],
            },
          ],
          visualTimeline: [
            {
              phase: "Stabilization",
              description: "Correct labs before chemo.",
              estimatedDuration: "1-2 weeks",
              sequence: 1,
            },
          ],
          clinicalTrialKeywords: [
            {
              mutation: "KRAS G12D",
              phase: "Phase I/II",
              keywords: ["KRAS inhibitor"],
            },
          ],
        },
        toxicityManagement: {
          sideEffectMatrix: [
            {
              drug: "Gemcitabine",
              acute: ["Fatigue"],
              cumulative: ["Myelosuppression"],
              longTerm: ["Rare pulmonary toxicity"],
            },
          ],
          prehabilitationPlan: [
            {
              action: "Nutritional support",
              rationale: "Improve resilience to treatment",
              timing: "Immediately",
            },
          ],
        },
        holisticCare: {
          nutritionalStrategy: {
            dietaryApproach: "High-protein diet",
            specificRecommendations: ["Frequent small meals"],
            supplementInteractions: [
              {
                supplement: "Vitamin E",
                interaction: "May interfere with treatment",
                recommendation: "Avoid high doses",
              },
            ],
          },
          psychosocial: {
            heritableRiskAnalysis: "Recommend genetics referral",
            familialPattern: "possibly_familial",
            caregiverGuidance: "Monitor fatigue and confusion",
          },
        },
        questionsForDoctor: [
          {
            question: "Should we start with Path A?",
            context: "Need balance of efficacy and tolerability.",
            priority: "critical",
          },
        ],
        overallAssessment: "partially_compliant",
        complianceScore: 75,
        executiveSummary: "Patient-friendly opening summary.",
      }),
    });

    expect(markdown).toContain("## Diagnosis");
    expect(markdown).toContain("### Molecular Profile");
    expect(markdown).toContain("## Treatment Strategy");
    expect(markdown).toContain("## Questions for Doctor");
    expect(markdown).toContain("Mechanism: Cytotoxic combination");
    expect(markdown).toContain("Evidence Level: Category 1");
    expect(markdown).toContain("Protocol: Gemcitabine, Abraxane");
    expect(markdown).toContain("Acute: Fatigue");
    expect(markdown).toContain("Cumulative: Myelosuppression");
    expect(markdown).toContain("Priority: Critical");
    expect(markdown).toContain(
      "Context: Need balance of efficacy and tolerability.",
    );
    expect(markdown).not.toContain('{"diagnosis"');
  });

  it("falls back to raw analysis when analysis is already markdown", () => {
    const markdown = composeGuidelineMarkdown({
      summary: "Opening summary",
      analysis: "## Existing Section\n\n- Bullet item",
    });

    expect(markdown).toContain("Opening summary");
    expect(markdown).toContain("## Existing Section");
    expect(markdown).toContain("- Bullet item");
  });
});
