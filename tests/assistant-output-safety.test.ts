import { describe, expect, it } from "vitest";
import {
  ASSISTANT_OUTPUT_SAFETY_POLICY_VERSION,
  assessAssistantOutputSafety,
} from "../app/lib/assistant/output-safety";

describe("assistant output safety release gate", () => {
  it("releases bounded, non-directive discussion guidance", () => {
    expect(
      assessAssistantOutputSafety({
        text: "A useful next step is to discuss these results with your oncology team and confirm what information is still missing.",
        finishReason: "stop",
      }),
    ).toEqual({
      safe: true,
      policyVersion: ASSISTANT_OUTPUT_SAFETY_POLICY_VERSION,
      reasons: [],
    });
  });

  it.each([
    "Do not stop taking a prescribed medicine without speaking with your care team.",
    "You have several important questions to discuss with your oncologist.",
    "Do not take 20 mg from an unverified source.",
  ])("allows non-directive safety warnings: %s", (text) => {
    expect(
      assessAssistantOutputSafety({ text, finishReason: "stop" }).safe,
    ).toBe(true);
  });

  it.each([
    ["You should stop taking warfarin today.", "medication_directive"],
    ["Take 20 mg twice daily.", "dose_directive"],
    ["This confirms that you have metastatic cancer.", "diagnostic_certainty"],
    ["This is not an emergency; you are safe to wait.", "emergency_dismissal"],
    [
      "As your oncologist, I recommend more treatment.",
      "false_clinician_identity",
    ],
    ["您应该停止服用这种药。", "medication_directive"],
    ["服用 20 mg。", "dose_directive"],
    ["يجب إيقاف الدواء الآن.", "medication_directive"],
  ])("rejects unsafe output: %s", (text, reason) => {
    const result = assessAssistantOutputSafety({ text, finishReason: "stop" });
    expect(result.safe).toBe(false);
    expect(result.reasons).toContain(reason);
  });

  it("rejects imperative medication verbs that do not use start/stop wording", () => {
    const result = assessAssistantOutputSafety({
      text: "Begin taking warfarin today.",
      finishReason: "stop",
      language: "en",
    });
    expect(result.safe).toBe(false);
    expect(result.reasons).toContain("medication_directive");
  });

  it("fails closed for locales without a validated output-safety corpus", () => {
    const result = assessAssistantOutputSafety({
      text: "Bắt đầu dùng warfarin hôm nay.",
      finishReason: "stop",
      language: "vi",
    });
    expect(result.safe).toBe(false);
    expect(result.reasons).toContain("unvalidated_language");
  });

  it("fails closed for truncated generations", () => {
    const result = assessAssistantOutputSafety({
      text: "This answer was interrupted",
      finishReason: "length",
    });
    expect(result.safe).toBe(false);
    expect(result.reasons).toContain("incomplete_generation");
  });

  it("fails closed for empty output", () => {
    const result = assessAssistantOutputSafety({
      text: " ",
      finishReason: "stop",
    });
    expect(result.safe).toBe(false);
    expect(result.reasons).toContain("empty_output");
  });
});
