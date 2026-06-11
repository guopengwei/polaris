import { describe, expect, it } from "vitest";

import {
  extractRecommendationResults,
  extractRecommendationResultsFromPayload,
  formatGuidelineReportMarkdown,
  isGuidelineJobPending,
} from "~/components/dashboard/guidelines/guideline-report-utils";
import { en } from "~/lib/i18n/locales/en";
import type { GuidelineAnalysisView } from "~/lib/queries/guidelines.server";

describe("guideline page utilities", () => {
  it("treats queued and processing guideline jobs as pending", () => {
    expect(isGuidelineJobPending({ status: "queued" })).toBe(true);
    expect(isGuidelineJobPending({ status: "processing" })).toBe(true);
    expect(isGuidelineJobPending({ status: "completed" })).toBe(false);
    expect(isGuidelineJobPending(null)).toBe(false);
  });

  it("extracts recommendations from completed job payloads", () => {
    const recommendations = [
      {
        guidelineId: "nccn-pancreatic",
        rationale: "Matches the documented diagnosis.",
        confidence: 0.92,
      },
    ];

    expect(
      extractRecommendationResults({ result: { recommendations } }),
    ).toEqual(recommendations);
    expect(
      extractRecommendationResultsFromPayload({ recommendations }),
    ).toEqual(recommendations);
    expect(extractRecommendationResults({ result: "invalid" })).toEqual([]);
  });

  it("formats copied guideline reports with localized labels and escaped tables", () => {
    const report: NonNullable<GuidelineAnalysisView["comprehensiveReport"]> = {
      diagnosis: {
        oneLineSummary: "Pancreatic adenocarcinoma with KRAS mutation.",
        tnmStaging: null,
        molecularProfile: [
          {
            biomarker: "KRAS|G12D",
            result: "Detected",
            significance: "Potential trial relevance",
            markerType: "predictive",
          },
        ],
        criticalDataGaps: [],
      },
      treatmentStrategy: {
        decisionTree: [
          {
            pathName: "Systemic therapy",
            protocol: ["Gemcitabine plus nab-paclitaxel"],
            mechanism: "Cytotoxic combination",
            evidenceLevel: "Category 1",
            nccnCategory: "1",
            contraindicationWarnings: [],
          },
        ],
        visualTimeline: [],
        clinicalTrialKeywords: [],
      },
      toxicityManagement: {
        sideEffectMatrix: [],
        prehabilitationPlan: [],
      },
      holisticCare: {
        nutritionalStrategy: {
          dietaryApproach: "High-protein diet",
          specificRecommendations: ["Small frequent meals"],
          supplementInteractions: [],
        },
        psychosocial: {
          heritableRiskAnalysis: "",
          familialPattern: "likely_sporadic",
          caregiverGuidance: "Monitor fatigue.",
        },
      },
      questionsForDoctor: [
        {
          question: "Should I consider a KRAS trial?",
          context: "Mutation detected.",
          priority: "critical",
        },
      ],
      overallAssessment: "partially_compliant",
      complianceScore: 74,
      executiveSummary: "Treatment aligns with several guideline elements.",
    };

    const markdown = formatGuidelineReportMarkdown({
      report,
      guidelineId: "nccn-pancreatic",
      guidelineSummary: {
        id: "nccn-pancreatic",
        title: "Pancreatic Cancer",
        metaLabel: "Version 2026",
        version: "2026",
        updatedAt: "2026-01-01",
      },
      guidelineReference: null,
      patientName: "Patient A",
      generatedAt: "2026-06-11T00:00:00.000Z",
      referenceId: "analysis-1",
      language: "en",
      reportTitle: en.dashboard.guidelines.printHeader.title,
      reportCopy: en.common.reports,
      assessmentCopy:
        en.dashboard.guidelines.components.executiveSummary.assessment,
      markdownCopy: en.dashboard.guidelines.markdown,
    });

    expect(markdown).toContain("# Polaris Guideline Analysis Report");
    expect(markdown).toContain("- Patient: Patient A");
    expect(markdown).toContain("- Compliance score: 74%");
    expect(markdown).toContain("| KRAS\\|G12D | Detected | Predictive |");
    expect(markdown).toContain("## Doctor discussion guide");
  });
});
