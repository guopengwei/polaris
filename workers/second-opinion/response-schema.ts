const stringSchema = { type: "string" } as const;
const confidenceSchema = {
  type: "string",
  enum: ["high", "moderate", "low"],
} as const;
const urgencySchema = {
  type: "string",
  enum: ["immediate", "high", "moderate", "routine"],
} as const;
const stringArraySchema = {
  type: "array",
  items: stringSchema,
} as const;

function objectArraySchema(
  properties: Record<string, unknown>,
  required: readonly string[],
) {
  return {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      properties,
      required,
    },
  } as const;
}

export const SECOND_OPINION_RESPONSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    assessmentStatus: {
      type: "string",
      enum: ["assessed", "partial", "insufficient_evidence", "not_assessed"],
    },
    executiveSummary: stringSchema,
    overallConfidence: confidenceSchema,
    diagnosticCertainty: {
      type: "object",
      additionalProperties: false,
      properties: {
        assessment: {
          type: "string",
          enum: ["high", "moderate", "needs_verification", "not_assessed"],
        },
        confidence: confidenceSchema,
        explanation: stringSchema,
        differentialDiagnoses: objectArraySchema(
          {
            condition: stringSchema,
            likelihood: stringSchema,
            rationale: stringSchema,
          },
          ["condition", "likelihood", "rationale"],
        ),
        recommendedTests: objectArraySchema(
          {
            test: stringSchema,
            urgency: urgencySchema,
            rationale: stringSchema,
          },
          ["test", "urgency", "rationale"],
        ),
        diagnosticQuality: stringSchema,
      },
      required: [
        "assessment",
        "confidence",
        "explanation",
        "differentialDiagnoses",
        "recommendedTests",
        "diagnosticQuality",
      ],
    },
    treatmentReview: {
      type: "object",
      additionalProperties: false,
      properties: {
        currentApproachAssessment: stringSchema,
        alignmentWithStandards: stringSchema,
        alternativeOptions: objectArraySchema(
          {
            name: stringSchema,
            rationale: stringSchema,
            evidenceLevel: stringSchema,
            nccnCategory: {
              type: "string",
              enum: ["1", "2A", "2B", "3"],
            },
            tradeoffs: stringSchema,
            confidence: confidenceSchema,
          },
          ["name", "rationale", "evidenceLevel", "tradeoffs", "confidence"],
        ),
        clinicalTrialMatching: objectArraySchema(
          {
            indication: stringSchema,
            biomarkers: stringArraySchema,
            keywords: stringArraySchema,
          },
          ["indication", "biomarkers", "keywords"],
        ),
        emergingTherapies: objectArraySchema(
          {
            therapy: stringSchema,
            status: stringSchema,
            relevance: stringSchema,
          },
          ["therapy", "status", "relevance"],
        ),
      },
      required: [
        "currentApproachAssessment",
        "alignmentWithStandards",
        "alternativeOptions",
        "clinicalTrialMatching",
        "emergingTherapies",
      ],
    },
    gapsIdentified: objectArraySchema(
      {
        gap: stringSchema,
        urgency: urgencySchema,
        impact: stringSchema,
      },
      ["gap", "urgency", "impact"],
    ),
    redFlags: objectArraySchema(
      {
        flag: stringSchema,
        severity: {
          type: "string",
          enum: ["critical", "high", "moderate"],
        },
        reasoning: stringSchema,
      },
      ["flag", "severity", "reasoning"],
    ),
    questionsForOncologist: objectArraySchema(
      {
        question: stringSchema,
        priority: {
          type: "string",
          enum: ["critical", "important", "helpful"],
        },
        context: stringSchema,
      },
      ["question", "priority", "context"],
    ),
    patientActions: objectArraySchema(
      {
        action: stringSchema,
        urgency: urgencySchema,
        rationale: stringSchema,
      },
      ["action", "urgency", "rationale"],
    ),
    candidAssessment: stringSchema,
    keyTakeaways: stringArraySchema,
    evidenceBindings: objectArraySchema(
      { statement: stringSchema, sourceRef: stringSchema, quote: stringSchema },
      ["statement", "sourceRef", "quote"],
    ),
  },
  required: [
    "assessmentStatus",
    "executiveSummary",
    "overallConfidence",
    "diagnosticCertainty",
    "treatmentReview",
    "gapsIdentified",
    "redFlags",
    "questionsForOncologist",
    "patientActions",
    "candidAssessment",
    "keyTakeaways",
  ],
} as const;
