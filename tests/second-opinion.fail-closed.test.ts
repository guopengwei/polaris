import { normalizeSecondOpinionPayload } from "@workers/second-opinion/serialize";
import { performSecondOpinion } from "@workers/second-opinion/shared";
import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { describe, expect, it, vi } from "vitest";

function insufficientEvidencePayload(): SecondOpinionPayload {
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
      "{}",
      "current-care-plan",
      null,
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
    expect(request.config).not.toHaveProperty("tools");
  });

  it("rejects treatment alternatives when evidence is insufficient", () => {
    const payload = insufficientEvidencePayload();
    payload.treatmentReview.alternativeOptions.push({
      name: "Unsupported regimen",
      rationale: "The missing source record does not support this option.",
      evidenceLevel: "Unknown",
      confidence: "low",
      tradeoffs: "Unknown without complete records.",
    });

    expect(normalizeSecondOpinionPayload(payload)).toBeNull();
  });

  it("rejects unsafe instructions hidden outside treatment fields", () => {
    const payload = insufficientEvidencePayload();
    payload.executiveSummary = "Start taking warfarin today.";

    expect(normalizeSecondOpinionPayload(payload)).toBeNull();
  });

  it("rejects dose-bearing patient treatment actions", () => {
    const payload = insufficientEvidencePayload();
    payload.assessmentStatus = "assessed";
    payload.diagnosticCertainty.assessment = "moderate";
    payload.patientActions.push({
      action: "Start 10 mg of the medication.",
      urgency: "immediate",
      rationale: "The model generated a dosing instruction.",
    });

    expect(normalizeSecondOpinionPayload(payload)).toBeNull();
  });

  it("rejects malformed or partial model output instead of synthesizing success", async () => {
    const generateContent = vi.fn(async () => ({ text: "{}" }));

    await expect(
      performSecondOpinion(
        { google: { models: { generateContent } } } as never,
        "Partial summary",
        "{}",
        "current-care-plan",
        null,
        "en",
      ),
    ).rejects.toThrow("malformed or incomplete output");
  });
});
