import { describe, expect, it, vi } from "vitest";

import {
  buildSelfReportDraftPrompt,
  createSelfReportDraftFromTranscript,
  normalizeSelfReportDraft,
} from "~/lib/voice/self-report-draft.server";

describe("self-report draft service", () => {
  it("normalizes draft fields to the existing self-report schema", () => {
    const draft = normalizeSelfReportDraft(
      {
        category: "symptom",
        symptom: "A".repeat(140),
        severity: "Very bad",
        recordedAt: "not-a-date",
        notes: "B".repeat(2100),
      },
      { recordedAtFallback: "2026-06-01" },
    );

    expect(draft.category).toBe("symptom");
    expect(draft.symptom).toHaveLength(120);
    expect(draft.severity).toBeNull();
    expect(draft.recordedAt).toBe("2026-06-01");
    expect(draft.notes).toHaveLength(2000);
    expect(draft.safetyReminder).toBe(false);
  });

  it("detects urgent language without rewriting the note", () => {
    const draft = normalizeSelfReportDraft(
      {
        category: "symptom",
        symptom: "Chest pain",
        severity: "critical",
        recordedAt: "2026-06-01",
        notes: "I have chest pain and trouble breathing.",
      },
      { recordedAtFallback: "2026-06-01" },
    );

    expect(draft.safetyReminder).toBe(true);
    expect(draft.notes).toBe("I have chest pain and trouble breathing.");
  });

  it("builds a language-aware prompt that forbids clinical inference", () => {
    const prompt = buildSelfReportDraftPrompt({
      transcript: "I felt nauseated last night.",
      language: "en",
      recordedAtFallback: "2026-06-01",
    });

    expect(prompt).toContain("Do not diagnose");
    expect(prompt).toContain("Do not infer facts");
    expect(prompt).toContain("2026-06-01");
    expect(prompt).toContain("I felt nauseated last night.");
  });

  it("creates a draft without persisting the transcript", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        category: "symptom",
        symptom: "Fatigue",
        severity: "moderate",
        recordedAt: "2026-06-01",
        notes: "Fatigue after treatment.",
      }),
    });

    const draft = await createSelfReportDraftFromTranscript({
      transcript: "Fatigue after treatment.",
      language: "en",
      recordedAtFallback: "2026-06-01",
      generateContent,
      model: "gemini-4-hydrogen",
    });

    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(draft).toEqual({
      category: "symptom",
      symptom: "Fatigue",
      severity: "moderate",
      recordedAt: "2026-06-01",
      notes: "Fatigue after treatment.",
      safetyReminder: false,
    });
  });

  it("parses fenced JSON responses from the model", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: `\`\`\`json
{
  "category": "symptom",
  "symptom": "Nausea",
  "severity": "mild",
  "recordedAt": "2026-06-01",
  "notes": "Mild nausea this morning."
}
\`\`\``,
    });

    const draft = await createSelfReportDraftFromTranscript({
      transcript: "Mild nausea this morning.",
      language: "en",
      recordedAtFallback: "2026-06-01",
      generateContent,
      model: "gemini-4-hydrogen",
    });

    expect(draft.symptom).toBe("Nausea");
    expect(draft.severity).toBe("mild");
  });

  it("rejects blank transcripts before calling the model", async () => {
    const generateContent = vi.fn();

    await expect(
      createSelfReportDraftFromTranscript({
        transcript: "   ",
        language: "en",
        recordedAtFallback: "2026-06-01",
        generateContent,
        model: "gemini-4-hydrogen",
      }),
    ).rejects.toThrow("Transcript is required.");
    expect(generateContent).not.toHaveBeenCalled();
  });
});
