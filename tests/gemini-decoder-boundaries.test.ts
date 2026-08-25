import { geminiRoundPayloadSchema } from "@workers/deep-search/gemini-schema";
import {
  assessmentResponseSchema,
  batchAssessmentResponseSchema,
  candidateEligibilityResponseSchema,
  trialSearchTermsResponseSchema,
} from "@workers/trial-matcher/gemini-schemas";
import { describe, expect, it } from "vitest";
import { geminiStructuredPayloadSchema } from "~/lib/documents/structured-extraction-schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";

describe("Gemini decoder boundaries", () => {
  it.each([
    ["structured extraction", geminiStructuredPayloadSchema, []],
    ["deep search", geminiRoundPayloadSchema, "wrong-root"],
    ["trial search terms", trialSearchTermsResponseSchema, []],
    ["candidate eligibility", candidateEligibilityResponseSchema, []],
    ["single assessment", assessmentResponseSchema, []],
    ["batch assessment", batchAssessmentResponseSchema, "wrong-root"],
  ])("rejects the wrong root type for %s", (_name, schema, value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });

  it("rejects wrong nested fields and malformed partial arrays", () => {
    expect(
      geminiStructuredPayloadSchema.safeParse({ labResults: [null] }).success,
    ).toBe(false);
    expect(
      trialSearchTermsResponseSchema.safeParse({ biomarkers: [42] }).success,
    ).toBe(false);
    expect(
      candidateEligibilityResponseSchema.safeParse({ candidates: [null] })
        .success,
    ).toBe(false);
  });

  it("accepts valid fenced JSON only after the domain schema validates it", () => {
    const parsed = parseGeminiJson(
      '```json\n{"condition":"lung cancer","biomarkers":[]}\n```',
    );
    expect(trialSearchTermsResponseSchema.safeParse(parsed).success).toBe(true);
  });
});
