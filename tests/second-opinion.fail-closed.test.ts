import { applySecondOpinionRecordOnlyPartial } from "@workers/second-opinion/index";
import { performSecondOpinion } from "@workers/second-opinion/shared";
import { buildGroundedEvidenceBundle } from "@workers/shared/grounded-evidence";
import { describe, expect, it, vi } from "vitest";

function insufficientEvidencePayload() {
  return {
    assessmentStatus: "insufficient_evidence",
    executiveSummary:
      "The supplied record is not sufficient for a clinical assessment.",
    overallConfidence: "low",
    diagnosticCertainty: {
      assessment: "not_assessed",
      confidence: "low",
      explanation: "A final pathology report was not supplied.",
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: "Key diagnostic source records are missing.",
    },
    treatmentReview: {
      currentApproachAssessment:
        "The treatment approach was not assessed from the supplied evidence.",
      alignmentWithStandards:
        "No complete guideline excerpt was supplied for comparison.",
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment:
      "Clinician review of the missing source records is needed before drawing conclusions.",
    keyTakeaways: [],
  };
}

describe("second-opinion generation safety boundary", () => {
  it("permits an explicit insufficient-evidence result without forced entries", async () => {
    const generateContent = vi.fn(async (_request: unknown) => ({
      text: JSON.stringify(insufficientEvidencePayload()),
    }));

    const result = await performSecondOpinion(
      { google: { models: { generateContent } } } as never,
      "A partial patient summary.",
      "en",
    );

    expect(result.assessmentStatus).toBe("insufficient_evidence");
    expect(result.diagnosticCertainty.assessment).toBe("not_assessed");
    expect(result.questionsForOncologist).toEqual([]);
    expect(result.treatmentReview.alternativeOptions).toEqual([]);

    const request = generateContent.mock.calls[0]?.[0] as {
      contents: Array<{ parts: Array<{ text: string }> }>;
      config: Record<string, unknown>;
    };
    const prompt = request.contents[0]?.parts[0]?.text ?? "";
    expect(prompt).not.toContain("Senior Independent Oncologist");
    expect(prompt).not.toContain("20+ years");
    expect(prompt).not.toContain("use the Google Search tool");
    expect(prompt).not.toContain("If this were your family member");
    expect(prompt).not.toContain("5-10 questions");
    expect(prompt).toContain("Every array may be empty");
    expect(prompt).toContain("never include a dose or schedule");
    expect(request.config.tools).toBeUndefined();
    expect(request.config.responseJsonSchema).toMatchObject({
      type: "object",
      additionalProperties: false,
      required: expect.arrayContaining([
        "assessmentStatus",
        "executiveSummary",
        "diagnosticCertainty",
        "treatmentReview",
        "candidAssessment",
      ]),
    });
  });

  it("preserves cited studies as separate evidence beyond a 24k patient summary", async () => {
    const generateContent = vi.fn(async (_request: unknown) => ({
      text: JSON.stringify(insufficientEvidencePayload()),
    }));
    await performSecondOpinion(
      { google: { models: { generateContent } } } as never,
      `${"x".repeat(24000)} PATIENT_TAIL`,
      "en",
      {
        studies: buildGroundedEvidenceBundle({
          status: "completed",
          steps: [
            { type: "google_search_call", arguments: { queries: ["study"] } },
            {
              type: "model_output",
              content: [
                {
                  type: "text",
                  text: "Published study findings.",
                  annotations: [
                    {
                      type: "url_citation",
                      url: "https://example.org/study",
                      title: "Study",
                      start_index: 0,
                      end_index: 25,
                    },
                  ],
                },
              ],
            },
          ],
        }),
      },
    );
    const request = generateContent.mock.calls[0]?.[0] as {
      contents: Array<{ parts: Array<{ text: string }> }>;
      config: Record<string, unknown>;
    };
    const prompt = request.contents[0]?.parts[0]?.text;
    expect(prompt).toContain("PATIENT_TAIL");
    expect(prompt).toContain("Published study findings.");
    expect(prompt).toContain('source="external:');
    expect(request.config.tools).toBeUndefined();
  });

  it("never gives invented external claims record provenance", async () => {
    const generateContent = vi.fn(async () => ({
      text: JSON.stringify({
        ...insufficientEvidencePayload(),
        keyTakeaways: ["New external trial cures cancer"],
        evidenceBindings: [
          {
            statement: "New external trial cures cancer",
            quote: "New external trial cures cancer",
            sourceRef: "patient:1",
          },
          {
            statement: "Record fact",
            quote: "Record fact",
            sourceRef: "patient:1",
          },
        ],
      }),
    }));
    const result = await performSecondOpinion(
      { google: { models: { generateContent } } } as never,
      "Record fact",
      "en",
      { promptVersion: 2 },
    );
    expect(result.evidenceBindings).toEqual([
      {
        statement: "Record fact",
        quote: "Record fact",
        sourceRef: "patient:1",
      },
    ]);
  });

  it("rejects malformed or partial model output instead of synthesizing success", async () => {
    const generateContent = vi.fn(async () => ({ text: "{}" }));

    await expect(
      performSecondOpinion(
        { google: { models: { generateContent } } } as never,
        "Partial summary",
        "en",
      ),
    ).rejects.toThrow("second_opinion_output_invalid:missing_top_level_fields");
  });

  it("classifies truncated model output before attempting to persist it", async () => {
    const generateContent = vi.fn(async () => ({
      text: "{}",
      candidates: [{ finishReason: "MAX_TOKENS" }],
    }));

    await expect(
      performSecondOpinion(
        { google: { models: { generateContent } } } as never,
        "Partial summary",
        "en",
      ),
    ).rejects.toThrow("second_opinion_output_invalid:incomplete_response");
  });

  it("delivers record-only partial mode without external evidence arrays", () => {
    const partial = applySecondOpinionRecordOnlyPartial(
      insufficientEvidencePayload() as never,
    );

    expect(partial.assessmentStatus).toBe("partial");
    expect(partial.treatmentReview.alternativeOptions).toEqual([]);
    expect(partial.treatmentReview.clinicalTrialMatching).toEqual([]);
    expect(partial.treatmentReview.emergingTherapies).toEqual([]);
    expect(partial.executiveSummary).toContain(
      "Recent studies could not be verified",
    );
  });

  it("localizes the record-only partial marker", () => {
    const partial = applySecondOpinionRecordOnlyPartial(
      insufficientEvidencePayload() as never,
      "zh",
    );

    expect(partial.executiveSummary).not.toContain(
      "Recent studies could not be verified",
    );
  });
});

it("binds only complete patient records and individual registered study spans", async () => {
  const record = "2026-01-15: Patient has no evidence of\nmetastatic disease.";
  const passage = "Study participants did not show a benefit.";
  const studies = buildGroundedEvidenceBundle({
    status: "completed",
    outputs: [
      { type: "google_search_call", arguments: { queries: ["test"] } },
      {
        type: "text",
        text: passage,
        annotations: [
          {
            type: "url_citation",
            title: "Test",
            url: "https://example.org/study",
            start_index: 0,
            end_index: passage.length,
          },
        ],
      },
    ],
  });
  const patient = (statement: string) => ({
    statement,
    quote: statement,
    sourceRef: "patient:1",
  });
  const study = (statement: string) => ({
    statement,
    quote: statement,
    sourceRef: studies.sources[0]!.id,
  });
  const bindings = [
    patient(record),
    patient("metastatic disease."),
    study("show a benefit."),
    study(passage),
  ];
  const generateContent = vi.fn(async () => ({
    text: JSON.stringify({
      ...insufficientEvidencePayload(),
      keyTakeaways: bindings.map((b) => b.statement),
      evidenceBindings: bindings,
    }),
  }));
  const result = await performSecondOpinion(
    { google: { models: { generateContent } } } as never,
    record + "\n\nOther details.",
    "en",
    { studies },
  );
  expect(result.evidenceBindings).toEqual([patient(record), study(passage)]);
  expect(result.keyTakeaways).toEqual([record, passage]);
});
