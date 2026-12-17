import { geminiRoundPayloadSchema } from "@workers/deep-search/gemini-schema";
import {
  assessmentResponseSchema,
  batchAssessmentResponseSchema,
  trialSearchTermsResponseSchema,
} from "@workers/trial-matcher/gemini-schemas";
import { describe, expect, it } from "vitest";
import {
  geminiStructuredPayloadSchema,
  labRowSchema,
} from "~/lib/documents/structured-extraction-schema";
import { parseGeminiJson } from "~/lib/gemini/parse-json";

describe("Gemini decoder boundaries", () => {
  it.each([
    ["structured extraction", geminiStructuredPayloadSchema, []],
    ["deep search", geminiRoundPayloadSchema, "wrong-root"],
    ["trial search terms", trialSearchTermsResponseSchema, []],
    ["single assessment", assessmentResponseSchema, []],
    ["batch assessment", batchAssessmentResponseSchema, "wrong-root"],
  ])("rejects the wrong root type for %s", (_name, schema, value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });

  it("rejects malformed lab rows without shifting valid observations", () => {
    const valid = { name: "Hemoglobin", value: "14.2", unit: "g/dL" };
    const { labResults } = geminiStructuredPayloadSchema.parse({
      labResults: [null, valid],
    });
    expect(labResults).toEqual([null, valid]);
    expect(labRowSchema.safeParse(labResults?.[0]).success).toBe(false);
    expect(labRowSchema.parse(labResults?.[1])).toEqual(valid);
  });

  it("rejects malformed array fields", () => {
    expect(
      geminiStructuredPayloadSchema.safeParse({ labResults: "invalid" })
        .success,
    ).toBe(false);
    expect(
      trialSearchTermsResponseSchema.safeParse({ biomarkers: [42] }).success,
    ).toBe(false);
  });

  it("accepts valid fenced JSON only after the domain schema validates it", () => {
    const parsed = parseGeminiJson(
      '```json\n{"condition":"lung cancer","biomarkers":[]}\n```',
    );
    expect(trialSearchTermsResponseSchema.safeParse(parsed).success).toBe(true);
  });
});
