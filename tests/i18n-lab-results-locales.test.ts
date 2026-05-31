import { describe, expect, it } from "vitest";

import {
  getMergedDictionary,
  type TranslationDictionary,
} from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";

const LAB_RESULT_TERMS: Record<Exclude<LanguageCode, "en">, string> = {
  ar: "مختبر",
  de: "laborergebnis",
  es: "resultado",
  fr: "résultat",
  id: "hasil lab",
  ja: "検査結果",
  ko: "검사 결과",
  lo: "ຜົນກວດ",
  ms: "keputusan makmal",
  my: "ဓာတ်ခွဲခန်းရလဒ်",
  sw: "maabara",
  th: "ผลแล็บ",
  vi: "kết quả xét nghiệm",
  zh: "实验室结果",
  "zh-Hant": "實驗室結果",
};

const LOCALE_CODES = Object.keys(LAB_RESULT_TERMS) as Array<
  Exclude<LanguageCode, "en">
>;

function normalizeText(value: string): string {
  return value.toLocaleLowerCase();
}

function assertContainsLabResultTerm(
  dictionary: TranslationDictionary,
  language: Exclude<LanguageCode, "en">,
) {
  const term = LAB_RESULT_TERMS[language];
  const biomarkers = dictionary.dashboard.biomarkers;
  const fields = [
    biomarkers.assistantSummary.emptyNoNumeric,
    biomarkers.assistantSummary.emptyNoReadings,
    biomarkers.assistantSummary.flaggedOneTemplate,
    biomarkers.assistantSummary.flaggedManyTemplate,
    biomarkers.assistantSummary.inRangeOneTemplate,
    biomarkers.assistantSummary.inRangeManyTemplate,
    biomarkers.dialog.title,
    biomarkers.dialog.description,
    biomarkers.toasts.saved,
    biomarkers.toasts.saveError,
  ];

  for (const field of fields) {
    expect(
      normalizeText(field),
      `${language} should translate Lab Results copy in "${field}"`,
    ).toContain(normalizeText(term));
  }
}

describe("lab results locale propagation", () => {
  it("propagates Lab Results wording to every supported locale", () => {
    for (const language of LOCALE_CODES) {
      const dictionary = getMergedDictionary(language);
      const biomarkers = dictionary.dashboard.biomarkers;

      expect(biomarkers.header.showingTemplate).toContain("{results}");
      expect(biomarkers.header.showingTemplate).not.toContain("{biomarkers}");
      expect(normalizeText(biomarkers.dialog.form.biomarkerLabel)).toContain(
        normalizeText(biomarkers.table.test),
      );
      assertContainsLabResultTerm(dictionary, language);
    }
  });
});
