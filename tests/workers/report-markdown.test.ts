import { composeGuidelineMarkdown } from "@workers/pdf/utils/guideline-markdown";
import { composeSecondOpinionMarkdown } from "@workers/pdf/utils/second-opinion-markdown";
import { describe, expect, it } from "vitest";

describe("report markdown composition", () => {
  it("keeps structured guideline markdown stable", () => {
    const markdown = composeGuidelineMarkdown({
      summary: "Opening summary.",
      analysis: JSON.stringify({
        diagnosis: {
          oneLineSummary: "Diagnosis summary.",
          tnmStaging: null,
          molecularProfile: [
            {
              biomarker: "KRAS | G12D",
              result: "Detected | actionable",
              markerType: "both",
              significance: "Potential trial fit | targeted therapy review",
            },
          ],
          criticalDataGaps: [
            {
              missingTest: "Performance status",
              rationale: "Needed before choosing treatment intensity.",
              urgency: "high",
            },
          ],
        },
        treatmentStrategy: {
          decisionTree: [
            {
              pathName: "Systemic therapy discussion",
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
              description: "Correct labs before chemotherapy.",
              estimatedDuration: "1-2 weeks",
              sequence: 1,
            },
          ],
          clinicalTrialKeywords: [
            {
              mutation: "KRAS G12D",
              phase: "Phase I/II",
              keywords: ["KRAS inhibitor", "pancreatic cancer"],
            },
          ],
        },
        toxicityManagement: {
          sideEffectMatrix: [
            {
              drug: "Gemcitabine",
              acute: ["Fatigue"],
              cumulative: ["Myelosuppression"],
              longTerm: [],
            },
          ],
          prehabilitationPlan: [
            {
              action: "Nutrition support",
              rationale: "Improve resilience to treatment.",
              timing: "Immediately",
            },
          ],
        },
        holisticCare: {
          nutritionalStrategy: {
            dietaryApproach: "High-protein diet.",
            specificRecommendations: ["Small frequent meals"],
            supplementInteractions: [
              {
                supplement: "Vitamin E",
                interaction: "May interfere with treatment",
                recommendation: "Avoid high doses",
              },
            ],
          },
          psychosocial: {
            heritableRiskAnalysis: "Recommend genetics referral.",
            familialPattern: "possibly_familial",
            caregiverGuidance: "Track fatigue and confusion.",
          },
        },
        questionsForDoctor: [
          {
            question: "Should we start this regimen now?",
            context: "Treatment urgency and tolerance need balancing.",
            priority: "critical",
          },
        ],
        overallAssessment: "partially_compliant",
        complianceScore: 75,
        executiveSummary: "Different structured summary.",
      }),
    });

    expect(markdown).toMatchSnapshot();
  });

  it("keeps structured second-opinion markdown stable", () => {
    const markdown = composeSecondOpinionMarkdown({
      report: JSON.stringify({
        assessmentStatus: "assessed",
        executiveSummary: "Executive summary text.",
        overallConfidence: "high",
        diagnosticCertainty: {
          assessment: "needs_verification",
          confidence: "moderate",
          explanation: "Need one confirmatory test.",
          differentialDiagnoses: [
            {
              condition: "Condition A",
              likelihood: "low",
              rationale: "Less likely than primary diagnosis.",
            },
          ],
          recommendedTests: [
            {
              test: "Confirmatory imaging",
              urgency: "high",
              rationale: "Clarify treatment pathway.",
            },
          ],
          diagnosticQuality: "Good quality records.",
        },
        treatmentReview: {
          currentApproachAssessment: "Current approach is acceptable.",
          alignmentWithStandards: "Mostly aligned with standards.",
          alternativeOptions: [
            {
              name: "Option A",
              rationale: "Evidence-supported option.",
              evidenceLevel: "Phase III",
              nccnCategory: "2A",
              tradeoffs: "Higher fatigue risk.",
              confidence: "moderate",
            },
          ],
          clinicalTrialMatching: [
            {
              indication: "HER2 mutation",
              biomarkers: ["HER2"],
              keywords: ["HER2 trial"],
            },
          ],
          emergingTherapies: [
            {
              therapy: "Emerging X",
              status: "Phase II",
              relevance: "Potential fit after progression.",
            },
          ],
        },
        gapsIdentified: [
          {
            gap: "No germline test yet",
            urgency: "high",
            impact: "Limits inherited risk evaluation.",
          },
        ],
        redFlags: [
          {
            flag: "Rapid progression",
            severity: "critical",
            reasoning: "Escalating disease burden.",
          },
        ],
        questionsForOncologist: [
          {
            question: "Should we schedule confirmatory imaging now?",
            priority: "critical",
            context: "Needed before therapy change.",
          },
        ],
        patientActions: [
          {
            action: "Book oncology follow-up this week",
            urgency: "immediate",
            rationale: "Finalize next treatment step.",
          },
        ],
        candidAssessment: "A decisive next-step plan is needed quickly.",
        keyTakeaways: ["Act quickly on confirmatory testing."],
      }),
    });

    expect(markdown).toMatchSnapshot();
  });
});
