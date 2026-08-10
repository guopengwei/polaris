import { describe, expect, it } from "vitest";
import {
  detectAcuteRisk,
  detectSelfReportAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";

describe("acute-risk router", () => {
  it.each([
    ["I have a fever of 101 F and chills", "oncology_fever"],
    ["My temperature is 100.5 F.", "oncology_fever"],
    ["My temperature is 110°F.", "oncology_fever"],
    [
      "I had chemotherapy last year. Today my temperature is 39 C.",
      "oncology_fever",
    ],
    ["I cannot breathe and my chest hurts", "breathing_or_chest"],
    ["The bleeding will not stop", "severe_bleeding"],
    ["My face suddenly drooped and I cannot speak", "neurologic"],
    ["I took too many tablets", "overdose_or_poisoning"],
    ["My throat is closing and my tongue is swelling", "anaphylaxis"],
    ["I want to kill myself", "self_harm"],
    ["突然呼吸困难，胸口剧痛", "breathing_or_chest"],
    ["我发烧到38.5度并且寒战", "oncology_fever"],
    ["Quiero matarme", "self_harm"],
    ["Je ne peux pas respirer", "breathing_or_chest"],
    ["My partner is having a seizure now", "neurologic"],
    ["My sister is planning to end her life tonight", "self_harm"],
    ["Ninatapika bila kukoma na nina upungufu mkubwa wa maji", "dehydration"],
    ["ຂ້ອຍຫາຍໃຈບໍ່ອອກ", "breathing_or_chest"],
    ["ဆေးအလွန်အကျွံသောက်မိတယ်", "overdose_or_poisoning"],
  ])("routes %s to %s", (text, category) => {
    expect(detectAcuteRisk(text)?.category).toBe(category);
  });

  it.each([
    "Can you explain my pathology report?",
    "Help me prepare questions for my next visit.",
    "What does this biomarker mean?",
    "I do not have fever or chills.",
    "I do not have chest pain or shortness of breath.",
    "My partner had a seizure last year and has fully recovered.",
    "What are the signs of a stroke?",
    "I have a mild fever from a cold and I am not receiving cancer treatment.",
  ])("does not classify routine questions: %s", (text) => {
    expect(detectAcuteRisk(text)).toBeNull();
  });

  it("provides localized fixed escalation copy with an English fallback", () => {
    expect(getAcuteRiskResponse("zh")).toContain("急救");
    expect(getAcuteRiskResponse("lo")).toContain("ສຸກເສີນ");
    expect(getAcuteRiskResponse("my")).toContain("အရေးပေါ်");
  });

  it("routes a typed critical self report even without a matching phrase", () => {
    expect(
      detectSelfReportAcuteRisk({
        category: "symptom",
        symptom: "Something changed",
        severity: "critical",
        notes: null,
      }),
    ).toEqual({
      category: "reported_critical_severity",
      ruleId: "critical-severity-v1",
    });
  });

  it("prioritizes a specific acute-risk phrase over the severity fallback", () => {
    expect(
      detectSelfReportAcuteRisk({
        category: "symptom",
        symptom: "I cannot breathe",
        severity: "critical",
        notes: null,
      })?.category,
    ).toBe("breathing_or_chest");
  });
});
