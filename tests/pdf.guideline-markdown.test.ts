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

  it("includes tumor guideline analysis and caregiver support for caregiver reports", () => {
    const markdown = composeGuidelineMarkdown({
      summary: "Caregiver opening summary.",
      audience: "caregiver",
      analysis: JSON.stringify({
        diagnosis: {
          oneLineSummary: "Pancreatic cancer diagnosis context",
          tnmStaging: null,
          molecularProfile: [],
          criticalDataGaps: [
            {
              missingTest: "Fever plan",
              rationale: "Clarify when to call.",
              urgency: "immediate",
            },
          ],
        },
        treatmentStrategy: {
          decisionTree: [
            {
              pathName: "Gemcitabine-based treatment discussion",
              protocol: ["Confirm regimen and intent with oncology"],
              mechanism: "Explains the likely systemic treatment plan",
              evidenceLevel: "NCCN-aligned systemic therapy option",
              nccnCategory: "2A",
              contraindicationWarnings: ["Call before changing medicines"],
            },
          ],
          visualTimeline: [
            {
              phase: "After treatment",
              description: "Track temperature and intake.",
              estimatedDuration: "72 hours",
              sequence: 1,
            },
          ],
          clinicalTrialKeywords: [],
        },
        toxicityManagement: {
          sideEffectMatrix: [
            {
              drug: "Fever or infection",
              acute: ["Check oral temperature"],
              cumulative: [],
              longTerm: [],
            },
          ],
          prehabilitationPlan: [
            {
              action: "Prepare visit notes",
              rationale: "Keeps treatment questions organized",
              timing: "Before the next oncology visit",
            },
          ],
        },
        holisticCare: {
          nutritionalStrategy: {
            dietaryApproach: "Track hydration.",
            specificRecommendations: [],
            supplementInteractions: [],
          },
          psychosocial: {
            heritableRiskAnalysis: "Not documented.",
            familialPattern: "likely_sporadic",
            caregiverGuidance: "Ask for respite before crisis.",
          },
        },
        questionsForDoctor: [
          {
            question: "What fever threshold should trigger a call?",
            context: "Caregiver needs clear escalation instructions.",
            priority: "critical",
          },
        ],
        overallAssessment: "partially_compliant",
        complianceScore: 70,
        executiveSummary: "Caregiver opening summary.",
      }),
    });

    expect(markdown).toContain("## Caregiver support brief");
    expect(markdown).toContain("## NCCN tumor guideline analysis");
    expect(markdown).toContain("### Diagnosis");
    expect(markdown).toContain("### Treatment strategy");
    expect(markdown).toContain("Gemcitabine-based treatment discussion");
    expect(markdown).toContain("## Watchlist and escalation");
    expect(markdown).toContain("## Preparation and coordination plan");
    expect(markdown).toContain("## Care-team questions");
  });
});
