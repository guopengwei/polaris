import {
  assertGeneratedLanguage,
  isTextLikelyEnglish,
  LanguageGenerationError,
  shouldApplyLanguageGuardrail,
} from "@workers/shared/language-guardrail";
import { describe, expect, it } from "vitest";

const ENGLISH_REPORT = Array.from({ length: 24 })
  .map(
    () =>
      "This is the report for you and your care team, and the goal is to help you understand the options and the evidence.",
  )
  .join(" ");

const SPANISH_REPORT = Array.from({ length: 24 })
  .map(
    () =>
      "Este es el informe para usted y su equipo médico, y el objetivo es ayudarle a comprender las opciones y la evidencia.",
  )
  .join(" ");

const ARABIC_REPORT = Array.from({ length: 10 })
  .map(
    () =>
      "هذا تقرير طبي موجه للمريض. هذا النص باللغة العربية ويحتوي على معلومات مهمة لمناقشتها مع الطبيب.",
  )
  .join(" ");

const CHINESE_REPORT = Array.from({ length: 10 })
  .map(
    () =>
      "这是一个面向患者的报告，用于解释治疗选择和证据。请与您的医生讨论这些建议。",
  )
  .join("");

const LAO_REPORT = Array.from({ length: 10 })
  .map(() => "ບົດລາຍງານນີ້ແມ່ນສຳລັບຜູ້ປ່ວຍ ເພື່ອອະທິບາຍແຜນການປິ່ນປົວ.")
  .join(" ");

const BURMESE_REPORT = Array.from({ length: 10 })
  .map(() => "ဤအစီရင်ခံစာသည် လူနာများအတွက် ကုသမှုအစီအစဉ်ကို ရှင်းပြရန်ဖြစ်သည်။")
  .join(" ");

describe("Language output guardrails", () => {
  it("fails explicitly when a retry still returns the wrong language", () => {
    expect(() =>
      assertGeneratedLanguage(ENGLISH_REPORT, "ar", "guideline"),
    ).toThrow(LanguageGenerationError);

    try {
      assertGeneratedLanguage(ENGLISH_REPORT, "ar", "guideline");
    } catch (error) {
      expect(error).toMatchObject({
        code: "language_generation_failed",
        expectedLanguage: "ar",
        artifact: "guideline",
      });
    }
  });

  it("detects likely English text", () => {
    expect(isTextLikelyEnglish(ENGLISH_REPORT)).toBe(true);
    expect(isTextLikelyEnglish(SPANISH_REPORT)).toBe(false);
    expect(isTextLikelyEnglish(ARABIC_REPORT)).toBe(false);
    expect(isTextLikelyEnglish(CHINESE_REPORT)).toBe(false);
  });

  it("does not apply guardrails for English expectations", () => {
    expect(shouldApplyLanguageGuardrail(ENGLISH_REPORT, "en")).toEqual({
      apply: false,
      reason: "expected_en",
    });
  });

  it("applies guardrails when a non-English expected language looks English", () => {
    expect(shouldApplyLanguageGuardrail(ENGLISH_REPORT, "es")).toEqual({
      apply: true,
      reason: "likely_english",
    });
  });

  it("applies guardrails when the expected script is missing", () => {
    expect(shouldApplyLanguageGuardrail(ENGLISH_REPORT, "ar")).toEqual({
      apply: true,
      reason: "missing_script",
    });
    expect(shouldApplyLanguageGuardrail(ENGLISH_REPORT, "zh")).toEqual({
      apply: true,
      reason: "missing_script",
    });
    expect(shouldApplyLanguageGuardrail(ENGLISH_REPORT, "lo")).toEqual({
      apply: true,
      reason: "missing_script",
    });
    expect(shouldApplyLanguageGuardrail(ENGLISH_REPORT, "my")).toEqual({
      apply: true,
      reason: "missing_script",
    });
  });

  it("does not apply guardrails when the expected script is present", () => {
    expect(shouldApplyLanguageGuardrail(ARABIC_REPORT, "ar")).toEqual({
      apply: false,
      reason: "ok",
    });
    expect(shouldApplyLanguageGuardrail(CHINESE_REPORT, "zh")).toEqual({
      apply: false,
      reason: "ok",
    });
    expect(shouldApplyLanguageGuardrail(LAO_REPORT, "lo")).toEqual({
      apply: false,
      reason: "ok",
    });
    expect(shouldApplyLanguageGuardrail(BURMESE_REPORT, "my")).toEqual({
      apply: false,
      reason: "ok",
    });
  });

  it("does not apply guardrails for very short text", () => {
    expect(shouldApplyLanguageGuardrail("This is short.", "es")).toEqual({
      apply: false,
      reason: "too_short",
    });
  });

  it("rejects short English output and short missing-script output", () => {
    expect(
      shouldApplyLanguageGuardrail(
        "This report is for you and your care team.",
        "es",
      ),
    ).toEqual({ apply: true, reason: "likely_english" });
    expect(
      shouldApplyLanguageGuardrail("This report explains treatment.", "ar"),
    ).toEqual({ apply: true, reason: "missing_script" });
  });
});
