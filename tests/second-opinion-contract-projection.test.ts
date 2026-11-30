import { SECOND_OPINION_RESPONSE_JSON_SCHEMA as provider } from "@workers/second-opinion/response-schema";
import { describe, expect, it } from "vitest";
import {
  classifySecondOpinionPayloadFailure,
  normalizeSecondOpinionPayload,
} from "~/lib/second-opinion/contract";
import {
  createFallbackSecondOpinionReport,
  normalizeSecondOpinionReport,
} from "~/lib/second-opinion/report";

const copy = {
  executiveSummary: "No assessment",
  diagnosticCertaintyExplanation: "Insufficient source records",
  diagnosticQuality: "Limited",
  treatmentAssessment: "Pending",
  alignmentWithStandards: "Pending",
  candidAssessment: "Review needed",
};
const report = createFallbackSecondOpinionReport(copy);

describe("Second Opinion report boundary", () => {
  it("keeps provider field requirements and clinical enums compatible", () => {
    expect(provider).toMatchObject({
      required: Object.keys(report),
      additionalProperties: false,
      properties: {
        assessmentStatus: {
          enum: [
            "assessed",
            "partial",
            "insufficient_evidence",
            "not_assessed",
          ],
        },
        diagnosticCertainty: {
          properties: {
            assessment: {
              enum: ["high", "moderate", "needs_verification", "not_assessed"],
            },
          },
        },
        treatmentReview: {
          properties: {
            alternativeOptions: {
              items: {
                required: [
                  "name",
                  "rationale",
                  "evidenceLevel",
                  "tradeoffs",
                  "confidence",
                ],
                properties: { nccnCategory: { enum: ["1", "2A", "2B", "3"] } },
              },
            },
          },
        },
        evidenceBindings: {
          items: { required: ["statement", "sourceRef", "quote"] },
        },
      },
    });
  });

  it("preserves historical binding metadata and accepts omitted or null categories", () => {
    const binding = {
      statement: "",
      sourceRef: " ref ",
      quote: " quoted ",
      annotation: 3,
    };
    const option = {
      name: " Option ",
      rationale: "Reason",
      evidenceLevel: "Evidence",
      tradeoffs: "Tradeoffs",
      confidence: "low",
    };
    const historical = {
      ...report,
      evidenceBindings: [binding, { sourceRef: "orphan" }],
      treatmentReview: {
        ...report.treatmentReview,
        alternativeOptions: [option, { ...option, nccnCategory: null }],
      },
    };
    const parsed = normalizeSecondOpinionPayload(historical);
    expect(parsed?.evidenceBindings).toEqual([binding]);
    expect(
      parsed?.treatmentReview.alternativeOptions.map((value) => [
        value.name,
        value.nccnCategory,
      ]),
    ).toEqual([
      ["Option", undefined],
      ["Option", undefined],
    ]);
    expect(normalizeSecondOpinionPayload(report)).toEqual({
      ...report,
      evidenceBindings: [],
    });
    expect(
      normalizeSecondOpinionPayload({ ...historical, candidAssessment: "" }),
    ).toBeNull();
    const patient = normalizeSecondOpinionReport(
      { ...historical, candidAssessment: "" },
      copy,
    );
    expect(patient.candidAssessment).toBe("");
    expect(patient.treatmentReview.alternativeOptions).toHaveLength(2);
    expect(patient).not.toHaveProperty("evidenceBindings");
  });

  it.each([
    ["truncated JSON", '{"assessmentStatus":', "not_an_object"],
    [
      "missing narrative",
      { ...report, candidAssessment: " " },
      "missing_top_level_fields",
    ],
    [
      "unknown diagnostic enum",
      {
        ...report,
        diagnosticCertainty: {
          ...report.diagnosticCertainty,
          assessment: "unassessed",
        },
      },
      "invalid_diagnostic_certainty",
    ],
    [
      "inconsistent assessment",
      {
        ...report,
        diagnosticCertainty: {
          ...report.diagnosticCertainty,
          assessment: "high",
        },
      },
      "inconsistent_assessment_status",
    ],
    [
      "missing action section",
      { ...report, patientActions: undefined },
      "invalid_action_sections",
    ],
    [
      "invalid option urgency",
      {
        ...report,
        patientActions: [
          { action: "Discuss", urgency: "asap", rationale: "Clarify" },
        ],
      },
      "invalid_payload",
    ],
  ])("rejects %s without exposing source text", (_, input, code) => {
    expect(normalizeSecondOpinionPayload(input)).toBeNull();
    expect(classifySecondOpinionPayloadFailure(input)).toBe(code);
  });
});
