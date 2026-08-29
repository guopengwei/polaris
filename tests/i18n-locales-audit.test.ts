import { describe, expect, it } from "vitest";
import { KNOWN_LANGUAGES } from "~/lib/i18n/config";
import {
  dictionaries,
  fallbackDictionary,
  getMergedDictionary,
} from "~/lib/i18n/dictionaries.sync.server";
import { en } from "~/lib/i18n/locales/en";
import type {
  TranslationDictionary,
  TranslationDictionaryOverride,
} from "~/lib/i18n/types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") {
    return false;
  }
  return Object.getPrototypeOf(value) === Object.prototype;
}

function collectPlaceholders(text: string): Set<string> {
  const placeholders = new Set<string>();
  const pattern = /\{([a-zA-Z0-9_]+)\}/g;
  for (const match of text.matchAll(pattern)) {
    if (match[1]) {
      placeholders.add(match[1]);
    }
  }
  return placeholders;
}

function collectMustachePlaceholders(text: string): Set<string> {
  const placeholders = new Set<string>();
  const pattern = /\{\{([a-zA-Z0-9_]+)\}\}/g;
  for (const match of text.matchAll(pattern)) {
    if (match[1]) {
      placeholders.add(match[1]);
    }
  }
  return placeholders;
}

const OPTIONAL_INFLECTION_PLACEHOLDERS = new Set([
  "s",
  "s_runs",
  "s_credits",
  "suffix",
]);

function expectSamePlaceholders(
  overrideText: string,
  baseText: string,
  path: string,
  mode: "equal" | "subset" | "none",
) {
  if (mode === "none") {
    return;
  }
  const overrideCurly = collectPlaceholders(overrideText);
  const baseCurly = collectPlaceholders(baseText);
  const overrideCurlyList = [...overrideCurly].sort();
  const baseCurlyList = [...baseCurly].sort();

  if (mode === "equal") {
    expect(
      overrideCurlyList.filter(
        (placeholder) => !OPTIONAL_INFLECTION_PLACEHOLDERS.has(placeholder),
      ),
      `Placeholder mismatch at ${path}`,
    ).toEqual(
      baseCurlyList.filter(
        (placeholder) => !OPTIONAL_INFLECTION_PLACEHOLDERS.has(placeholder),
      ),
    );

    const overrideMustache = collectMustachePlaceholders(overrideText);
    const baseMustache = collectMustachePlaceholders(baseText);
    expect(
      [...overrideMustache].sort(),
      `Mustache placeholder mismatch at ${path}`,
    ).toEqual([...baseMustache].sort());
    return;
  }

  for (const placeholder of overrideCurlyList) {
    expect(
      baseCurly.has(placeholder),
      `Unexpected placeholder "{${placeholder}}" at ${path}`,
    ).toBe(true);
  }

  const overrideMustache = collectMustachePlaceholders(overrideText);
  const baseMustache = collectMustachePlaceholders(baseText);
  for (const placeholder of overrideMustache) {
    expect(
      baseMustache.has(placeholder),
      `Unexpected mustache placeholder "{{${placeholder}}}" at ${path}`,
    ).toBe(true);
  }
}

function auditOverride({
  overrideValue,
  baseValue,
  path,
  errors,
  placeholderMode,
}: {
  overrideValue: unknown;
  baseValue: unknown;
  path: string;
  errors: string[];
  placeholderMode: "equal" | "subset" | "none";
}) {
  if (overrideValue === undefined) {
    return;
  }

  if (typeof overrideValue === "string") {
    if (typeof baseValue !== "string") {
      errors.push(
        `${path}: override is string but base is ${typeof baseValue}`,
      );
      return;
    }
    expectSamePlaceholders(overrideValue, baseValue, path, placeholderMode);
    return;
  }

  if (typeof overrideValue === "number" || typeof overrideValue === "boolean") {
    if (typeof baseValue !== typeof overrideValue) {
      errors.push(
        `${path}: override is ${typeof overrideValue} but base is ${typeof baseValue}`,
      );
    }
    return;
  }

  if (Array.isArray(overrideValue)) {
    if (!Array.isArray(baseValue)) {
      errors.push(`${path}: override is array but base is not array`);
      return;
    }
    for (let index = 0; index < overrideValue.length; index++) {
      auditOverride({
        overrideValue: overrideValue[index],
        baseValue: baseValue[index],
        path: `${path}[${index}]`,
        errors,
        placeholderMode,
      });
    }
    return;
  }

  if (isPlainObject(overrideValue)) {
    if (!isPlainObject(baseValue)) {
      errors.push(`${path}: override is object but base is not object`);
      return;
    }
    for (const [key, childOverride] of Object.entries(overrideValue)) {
      if (!(key in baseValue)) {
        errors.push(`${path}.${key}: unknown key (not in en.ts)`);
        continue;
      }
      auditOverride({
        overrideValue: childOverride,
        baseValue: baseValue[key],
        path: `${path}.${key}`,
        errors,
        placeholderMode,
      });
    }
    return;
  }

  errors.push(`${path}: unsupported value type`);
}

function auditCoverage({
  overrideValue,
  baseValue,
  path,
  errors,
}: {
  overrideValue: unknown;
  baseValue: unknown;
  path: string;
  errors: string[];
}) {
  if (
    typeof baseValue === "string" ||
    typeof baseValue === "number" ||
    typeof baseValue === "boolean" ||
    baseValue === null
  ) {
    if (overrideValue === undefined) {
      errors.push(`${path}: missing translation`);
    }
    return;
  }

  if (Array.isArray(baseValue)) {
    if (!Array.isArray(overrideValue)) {
      errors.push(`${path}: missing array translation`);
      return;
    }
    for (let index = 0; index < baseValue.length; index++) {
      auditCoverage({
        overrideValue: overrideValue[index],
        baseValue: baseValue[index],
        path: `${path}[${index}]`,
        errors,
      });
    }
    return;
  }

  if (isPlainObject(baseValue)) {
    const nextOverride = isPlainObject(overrideValue)
      ? overrideValue
      : undefined;
    for (const [key, childBase] of Object.entries(baseValue)) {
      auditCoverage({
        overrideValue: nextOverride?.[key],
        baseValue: childBase,
        path: `${path}.${key}`,
        errors,
      });
    }
  }
}

function collectStringLeaves(
  value: unknown,
  path: string,
  leaves: Record<string, string> = {},
) {
  if (typeof value === "string") {
    leaves[path] = value;
    return leaves;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      collectStringLeaves(item, `${path}[${index}]`, leaves);
    });
    return leaves;
  }

  if (isPlainObject(value)) {
    for (const [key, child] of Object.entries(value)) {
      collectStringLeaves(child, `${path}.${key}`, leaves);
    }
  }

  return leaves;
}

describe("i18n locale overrides", () => {
  it("stay within the en.ts dictionary shape and preserve placeholders", () => {
    const baseDictionary: TranslationDictionary = fallbackDictionary;

    const errors: string[] = [];
    for (const [languageCode, override] of Object.entries(dictionaries)) {
      if (languageCode === "en") {
        continue;
      }

      auditOverride({
        overrideValue: override as TranslationDictionaryOverride,
        baseValue: baseDictionary,
        path: languageCode,
        errors,
        placeholderMode: "equal",
      });
    }

    expect(errors).toEqual([]);
  });

  it("covers every leaf from en.ts in each non-English locale", () => {
    const baseDictionary: TranslationDictionary = fallbackDictionary;
    const errors: string[] = [];

    for (const [languageCode, override] of Object.entries(dictionaries)) {
      if (languageCode === "en") {
        continue;
      }

      auditCoverage({
        overrideValue: override as TranslationDictionaryOverride,
        baseValue: baseDictionary,
        path: languageCode,
        errors,
      });
    }

    expect(errors).toEqual([]);
  });

  it("has managed patient upload link copy in the English fallback", () => {
    expect(en.dashboard.caregiver.uploadLinks.createButton).toBe(
      "Create upload link",
    );
    expect(en.publicUpload.agreement.checkboxLabel).toContain(
      "does not authorize research or model-improvement use",
    );
  });

  it("defines self-report dictation copy for every supported language", () => {
    for (const { code } of KNOWN_LANGUAGES) {
      const dict = getMergedDictionary(code);
      const dictation = dict.dashboard.selfReports.dialog.dictation;
      expect(dictation.start, code).toBeTruthy();
      expect(dictation.disclosureTitle, code).toBeTruthy();
      expect(dictation.disclosureDescription, code).toContain("Google");
      expect(dictation.disclosureContinue, code).toBeTruthy();
      expect(dictation.disclosureCancel, code).toBeTruthy();
      expect(dictation.stop, code).toBeTruthy();
      expect(dictation.cancel, code).toBeTruthy();
      expect(dictation.useTranscript, code).toBeTruthy();
      expect(dictation.drafting, code).toBeTruthy();
      expect(dictation.generated, code).toBeTruthy();
      expect(dictation.safetyReminder, code).toBeTruthy();
      expect(dictation.draftError, code).toBeTruthy();
      expect(dictation.errors["microphone-unavailable"], code).toBeTruthy();
      expect(dictation.errors["token-unavailable"], code).toBeTruthy();
      expect(dictation.errors["connection-failed"], code).toBeTruthy();
      expect(dictation.errors["not-supported"], code).toBeTruthy();
    }
  });

  it("omits removed landing testimonials from every locale", () => {
    for (const { code } of KNOWN_LANGUAGES) {
      expect(getMergedDictionary(code).landing, code).not.toHaveProperty(
        "testimonials",
      );
    }
  });

  it("does not make absolute compliance, encryption, audit, or data-residency claims", () => {
    const absoluteResidencyClaims =
      /never leaves|تبقى آمنة تمامًا ضمن|chiffrement de bout en bout|tidak pernah meninggalkan|벗어나지 않습니다|ບໍ່ເຄີຍອອກຈາກ|tidak akan meninggalkan|ဘယ်သောအခါမှ မထားခဲ့|haziondoki|ไม่มีการส่งข้อมูลออกนอก|lưu trữ riêng biệt trong|永远不会离开|資料不出/i;
    const permanentAuditClaims =
      /immutable audit|permanent audit|سجل مراجعة دائم|dauerhaften Prüfprotokoll|pista de auditoría permanente|piste d'audit permanente|jejak audit permanen|永続的な監査証跡|영구 감사 추적|ເສັ້ນທາງການກວດສອບຖາວອນ|jejak audit kekal|အမြဲတမ်းစာရင်းစစ်လမ်းကြောင်း|kumbukumbu ya ukaguzi ya kudumu|บันทึกการตรวจสอบถาวร|nhật ký kiểm toán vĩnh viễn|永久审计|永久稽核/i;

    for (const { code } of KNOWN_LANGUAGES) {
      const dict = getMergedDictionary(code);
      const claims = [
        dict.landing.hero.trustBadges[2],
        dict.supportWorkspace.patientExperience.landingContent.hero.reassurance,
        dict.dashboard.marketplace.summaryCards.privacy.helper,
        dict.staticPages.features.sections[2]?.items[0]?.description,
        dict.staticPages.features.security.items[1]?.description,
      ].filter((value): value is string => Boolean(value));
      const combinedClaims = claims.join(" ");

      expect(combinedClaims, code).not.toMatch(/HIPAA|AES-GCM/i);
      expect(
        dict.dashboard.documents.upload.features.storage.description,
        code,
      ).not.toMatch(absoluteResidencyClaims);
      expect(
        dict.dashboard.marketplace.summaryCards.privacy.helper,
        code,
      ).not.toMatch(permanentAuditClaims);

      const messageTemplate = dict.emails.templates.message_received;
      expect(
        `${messageTemplate.subject} ${messageTemplate.html} ${messageTemplate.text}`,
        code,
      ).not.toMatch(/\{\{(?:firstName|senderName|message)\}\}/);
    }
  });

  it("does not advertise unsupported extraction accuracy", () => {
    const unsupportedAccuracyClaim =
      /high accuracy|alta precisión|hoher genauigkeit|높은 정확도|ketepatan tinggi|دقة عالية|độ chính xác cao|akurasi tinggi|ความแม่นยำสูง|ຄວາມຖືກຕ້ອງສູງ/i;

    for (const { code } of KNOWN_LANGUAGES) {
      const extraction =
        getMergedDictionary(code).staticPages.features.sections[0]?.items[0]
          ?.description;
      expect(extraction, code).not.toMatch(unsupportedAccuracyClaim);
    }
  });

  it("uses screening language instead of eligibility marketing claims", () => {
    const eligibilityMarketing =
      /eligibility details|资格详情|資格詳情|critères d’éligibilité|Eignungsdetails|適格性の詳細|적격성 세부|rincian kelayakan|butiran kelayakan|รายละเอียดคุณสมบัติ|chi tiết điều kiện tham gia|تفاصيل الأهلية|detalles de elegibilidad|maelezo ya ustahiki|ລາຍລະອຽດເງື່ອນໄຂ|ကိုက်ညီမှုအရည်အချင်း အသေးစိတ်|ပါဝင်ခွင့်အသေးစိတ်/i;

    for (const { code } of KNOWN_LANGUAGES) {
      const landing = getMergedDictionary(code).landing;
      const publicTrialCopy = [
        landing.patients.features.supportTeam.description,
        landing.caregivers.features.clinicalTrialMatching.description,
      ].join(" ");
      expect(publicTrialCopy, code).not.toMatch(eligibilityMarketing);
    }
  });

  it("fully localizes public upload copy in non-English locales", () => {
    const englishLeaves = collectStringLeaves(en.publicUpload, "publicUpload");
    const errors: string[] = [];

    for (const [languageCode, override] of Object.entries(dictionaries)) {
      if (languageCode === "en") {
        continue;
      }

      const localizedLeaves = collectStringLeaves(
        (override as TranslationDictionaryOverride).publicUpload,
        "publicUpload",
      );

      for (const [path, englishText] of Object.entries(englishLeaves)) {
        if (localizedLeaves[path] === englishText) {
          errors.push(`${languageCode}.${path}: still uses English fallback`);
        }
      }
    }

    expect(errors).toEqual([]);
  });
});
