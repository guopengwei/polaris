import { composeSecondOpinionMarkdown } from "@workers/pdf/utils/second-opinion-markdown";
import { describe, expect, it } from "vitest";

describe("second-opinion markdown composition", () => {
  it("formats JSON report payload into sectioned markdown", () => {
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

    expect(markdown).not.toContain("Candid Assessment");
    expect(markdown).not.toContain(
      "A decisive next-step plan is needed quickly.",
    );
    expect(markdown).toContain("## Executive Summary");
    expect(markdown).toContain("## Diagnostic Certainty");
    expect(markdown).toContain("## Treatment Review");
    expect(markdown).toContain("## Questions for Oncologist");
    expect(markdown).toContain("Alternative options: Option A");
    expect(markdown).toContain("Clinical trial matching: HER2 mutation");
    expect(markdown).not.toContain('{"executiveSummary"');
  });

  it("withholds legacy markdown without an audience boundary", () => {
    const markdown = composeSecondOpinionMarkdown({
      report: "## Existing Report\n\n- Bullet item",
    });

    expect(markdown).toBe("");
    expect(
      composeSecondOpinionMarkdown({
        report: '{"candidAssessment":"unparsed"',
      }),
    ).toBe("");
  });

  it("repairs malformed JSON payloads that contain raw newlines", () => {
    const malformed = [
      '{"assessmentStatus":"assessed","executiveSummary":"Line one',
      'Line two","overallConfidence":"high","diagnosticCertainty":',
      '{"assessment":"high","confidence":"high","explanation":"ok",',
      '"differentialDiagnoses":[],"recommendedTests":[],',
      '"diagnosticQuality":"good"},"treatmentReview":',
      '{"currentApproachAssessment":"ok","alignmentWithStandards":"ok",',
      '"alternativeOptions":[],"clinicalTrialMatching":[],',
      '"emergingTherapies":[]},"gapsIdentified":[],"redFlags":[],',
      '"questionsForOncologist":[],"patientActions":[],',
      '"candidAssessment":"ok","keyTakeaways":[]}',
    ].join("\n");

    const markdown = composeSecondOpinionMarkdown({ report: malformed });

    expect(markdown).not.toContain("Candid Assessment");
    expect(markdown).not.toContain(
      "A decisive next-step plan is needed quickly.",
    );
    expect(markdown).toContain("## Executive Summary");
    expect(markdown).toContain("Line one\nLine two");
    expect(markdown).not.toContain('{"executiveSummary"');
  });

  it("parses JSON payload wrapped in markdown code fences", () => {
    const fenced = [
      "```json",
      '{"assessmentStatus":"assessed","executiveSummary":"summary","overallConfidence":"high",',
      '"diagnosticCertainty":{"assessment":"high","confidence":"high",',
      '"explanation":"ok","differentialDiagnoses":[],',
      '"recommendedTests":[],"diagnosticQuality":"good"},',
      '"treatmentReview":{"currentApproachAssessment":"ok",',
      '"alignmentWithStandards":"ok","alternativeOptions":[],',
      '"clinicalTrialMatching":[],"emergingTherapies":[]},',
      '"gapsIdentified":[],"redFlags":[],"questionsForOncologist":[],',
      '"patientActions":[],"candidAssessment":"ok","keyTakeaways":[]}',
      "```",
    ].join("\n");

    const markdown = composeSecondOpinionMarkdown({ report: fenced });

    expect(markdown).not.toContain("Candid Assessment");
    expect(markdown).not.toContain(
      "A decisive next-step plan is needed quickly.",
    );
    expect(markdown).toContain("## Executive Summary");
    expect(markdown).toContain("summary");
    expect(markdown).not.toContain("```json");
  });
});
