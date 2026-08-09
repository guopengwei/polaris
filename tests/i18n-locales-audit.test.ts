import { describe, expect, it } from "vitest";
import { SUPPORTED_LANGUAGES } from "~/lib/i18n/config";
import {
  dictionaries,
  fallbackDictionary,
  getMergedDictionary,
} from "~/lib/i18n/dictionaries.sync.server";
import { en } from "~/lib/i18n/locales/en";
import { localePricingOverrides } from "~/lib/i18n/pricing-locales";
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

const TESTIMONIAL_TRUST_CONTRACT: Record<
  string,
  {
    author: string;
    illustrative: RegExp;
    verification: RegExp;
    clinicalOutcome: RegExp;
    legacyOutcomeClaim: RegExp;
  }
> = {
  en: {
    author: "Illustrative scenario",
    illustrative: /illustrative|fictional/i,
    verification: /not verified/i,
    clinicalOutcome: /not .*clinical outcome claims/i,
    legacyOutcomeClaim: /real stories|better treatment|life-changing|new hope/i,
  },
  ar: {
    author: "سيناريو توضيحي",
    illustrative: /توضيحي|خيالية/,
    verification: /ليست شهادات عملاء موثّقة/,
    clinicalOutcome: /ليست .*النتائج السريرية/,
    legacyOutcomeClaim:
      /قصص واقعية|خيارات علاج أفضل|أملًا جديدًا|تغيير إيجابي جذري|يغير حيات/,
  },
  de: {
    author: "Illustratives Szenario",
    illustrative: /illustrativ|fiktiv/i,
    verification: /weder verifizierte Kundenberichte/i,
    clinicalOutcome: /weder .*noch Aussagen zu klinischen Ergebnissen/i,
    legacyOutcomeClaim:
      /Weg zu besseren Optionen|neue Hoffnung|positiv verändert|nie entdeckt hätte/i,
  },
  es: {
    author: "Escenario ilustrativo",
    illustrative: /ilustrativ|fictici/i,
    verification: /no son testimonios verificados/i,
    clinicalOutcome: /no son .*ni afirmaciones sobre resultados clínicos/i,
    legacyOutcomeClaim:
      /Historias reales|mejores opciones de tratamiento|nueva esperanza|cambio positivo|opciones vitales/i,
  },
  fr: {
    author: "Scénario fictif",
    illustrative: /fictif/i,
    verification: /ni de témoignages clients vérifiés/i,
    clinicalOutcome: /ni .*ni d’allégations de résultats cliniques/i,
    legacyOutcomeClaim:
      /Témoignages d’espoir|meilleures options de traitement|retrouvent espoir|ajuster positivement|n’aurais jamais trouvé/i,
  },
  id: {
    author: "Skenario ilustratif",
    illustrative: /ilustratif|fiktif/i,
    verification: /bukan testimoni pelanggan terverifikasi/i,
    clinicalOutcome: /bukan .*atau klaim hasil klinis/i,
    legacyOutcomeClaim:
      /Kisah Nyata|pilihan pengobatan yang lebih baik|harapan baru|perubahan positif|mengubah hidup/i,
  },
  ja: {
    author: "架空の例",
    illustrative: /架空/,
    verification: /確認済みの利用者の体験談.*ではありません/,
    clinicalOutcome: /臨床結果に関する主張ではありません/,
    legacyOutcomeClaim:
      /希望と前向きな一歩の物語|よりよい治療|新しい希望|人生を変える|より良い方向/,
  },
  ko: {
    author: "가상 예시",
    illustrative: /가상/,
    verification: /검증된 고객 후기.*아닙니다/,
    clinicalOutcome: /임상 결과에 대한 주장이 아닙니다/,
    legacyOutcomeClaim:
      /실제 후기|더 나은 치료|새로운 희망|생명을 바꿀|긍정적으로 바꿀/,
  },
  lo: {
    author: "ສະຖານະການສົມມຸດ",
    illustrative: /ສົມມຸດ/,
    verification: /ບໍ່ແມ່ນຄຳຢືນຢັນ.*ກວດສອບແລ້ວ/,
    clinicalOutcome: /ບໍ່ແມ່ນ.*ຫຼື ການອ້າງຜົນທາງຄລີນິກ/,
    legacyOutcomeClaim: /ຄວາມຫວັງ|ທາງເລືອກການປິ່ນປົວທີ່ດີກວ່າ|ປ່ຽນແປງຊີວິດ|ປ່ຽນແປງທີ່ດີ/,
  },
  ms: {
    author: "Senario ilustrasi",
    illustrative: /ilustrasi|rekaan/i,
    verification: /bukan testimoni pelanggan yang disahkan/i,
    clinicalOutcome: /bukan .*atau dakwaan hasil klinikal/i,
    legacyOutcomeClaim:
      /Kisah benar|pilihan rawatan yang lebih baik|harapan baharu|perubahan positif|mengubah hidup/i,
  },
  my: {
    author: "စိတ်ကူးယဉ် ဥပမာ",
    illustrative: /စိတ်ကူးယဉ်/,
    verification: /အတည်ပြုထားသော.*သက်သေခံချက်များ.*မဟုတ်ပါ/,
    clinicalOutcome: /ဆေးဘက်ဆိုင်ရာ ရလဒ် အဆိုများ မဟုတ်ပါ/,
    legacyOutcomeClaim:
      /ဖြစ်ရပ်မှန်ဇာတ်လမ်းများ|ပိုမိုကောင်းမွန်သော ကုသမှုရွေးချယ်စရာများ|မျှော်လင့်ချက်အသစ်|အပြုသဘောဆောင်သောပြောင်းလဲမှု|ဘဝပြောင်းလဲနိုင်ချေ/,
  },
  sw: {
    author: "Hali ya kubuni",
    illustrative: /kubuni/i,
    verification: /si ushuhuda wa wateja uliothibitishwa/i,
    clinicalOutcome: /si .*wala madai ya matokeo ya kliniki/i,
    legacyOutcomeClaim:
      /Hadithi halisi|chaguo bora za matibabu|matumaini mapya|mabadiliko chanya|kubadilisha maisha/i,
  },
  th: {
    author: "สถานการณ์สมมติ",
    illustrative: /สมมติ/,
    verification: /ไม่ใช่คำรับรองจากลูกค้าที่ได้รับการยืนยัน/,
    clinicalOutcome: /ไม่ใช่.*หรือคำกล่าวอ้างผลลัพธ์ทางคลินิก/,
    legacyOutcomeClaim:
      /เรื่องราวแห่งความหวัง|ทางเลือกการรักษาที่ดีกว่า|ความหวังใหม่|ปรับเปลี่ยนไปในทางที่ดีขึ้น|เปลี่ยนชีวิต/,
  },
  vi: {
    author: "Tình huống minh họa",
    illustrative: /minh họa|hư cấu/i,
    verification: /không phải lời chứng thực.*được xác minh/i,
    clinicalOutcome: /không phải .*hay tuyên bố về kết quả lâm sàng/i,
    legacyOutcomeClaim:
      /câu chuyện về hy vọng|lựa chọn điều trị tốt hơn|hy vọng mới|thay đổi tích cực|phù hợp với tôi/i,
  },
  "zh-Hant": {
    author: "虛構範例",
    illustrative: /虛構/,
    verification: /並非經核實的客戶見證/,
    clinicalOutcome: /也不構成臨床結果聲明/,
    legacyOutcomeClaim: /真實故事|更優治療方案|尋找新希望|積極調整|改變命運/,
  },
  zh: {
    author: "虚构示例",
    illustrative: /虚构/,
    verification: /并非经核实的客户评价/,
    clinicalOutcome: /也不构成临床结果声明/,
    legacyOutcomeClaim:
      /真实的希望故事|更优的治疗方案|发现新机|积极调整|改变生活/,
  },
};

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

  it("cover every leaf from en.ts in each non-English locale", () => {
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

  it("keep pricing overrides within the dictionary shape and preserve placeholders", () => {
    const baseDictionary: TranslationDictionary = fallbackDictionary;
    const errors: string[] = [];

    for (const [languageCode, override] of Object.entries(
      localePricingOverrides,
    )) {
      auditOverride({
        overrideValue: override as TranslationDictionaryOverride,
        baseValue: baseDictionary,
        path: `pricing.${languageCode}`,
        errors,
        placeholderMode: "equal",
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
    for (const { code } of SUPPORTED_LANGUAGES) {
      const dict = getMergedDictionary(code);
      const dictation = dict.dashboard.selfReports.dialog.dictation;
      expect(dictation.start, code).toBeTruthy();
      expect(dictation.disclosureTitle, code).toBeTruthy();
      expect(dictation.disclosureDescription, code).toContain("Google Gemini");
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

  it("labels landing workflows as fictional and avoids testimonial outcome claims", () => {
    for (const { code } of SUPPORTED_LANGUAGES) {
      const contract = TESTIMONIAL_TRUST_CONTRACT[code];
      expect(contract, code).toBeDefined();
      if (!contract) {
        continue;
      }

      const landing = getMergedDictionary(code).landing;
      const workflows = Object.values(landing.testimonials.list);
      expect(landing.testimonials.heading, code).toMatch(contract.illustrative);
      expect(landing.testimonials.description, code).toMatch(
        contract.illustrative,
      );
      expect(landing.testimonials.description, code).toMatch(
        contract.verification,
      );
      expect(landing.testimonials.description, code).toMatch(
        contract.clinicalOutcome,
      );
      expect(
        workflows.map(({ author }) => author),
        `${code} uses generic scenario labels`,
      ).toEqual([contract.author, contract.author, contract.author]);

      const regulatedCopy = [
        ...workflows.flatMap(({ quote, author, role }) => [
          quote,
          author,
          role,
        ]),
        landing.cta.heading,
        landing.cta.description,
        landing.footer.description,
      ].join(" ");
      expect(regulatedCopy, code).not.toMatch(contract.legacyOutcomeClaim);
      expect(regulatedCopy, code).not.toMatch(
        /Sarah M\.|David L\.|Jennifer K\.|سارة م\.|ديفيد ل\.|جينيفر ك\.|サラ・M|デビッド・L|ဂျနီဖာကေ|ซาราห์ เอ็ม|เดวิด แอล|เจนนิเฟอร์ เค/,
      );
    }
  });

  it("does not make absolute compliance, encryption, audit, or data-residency claims", () => {
    const absoluteResidencyClaims =
      /never leaves|تبقى آمنة تمامًا ضمن|chiffrement de bout en bout|tidak pernah meninggalkan|벗어나지 않습니다|ບໍ່ເຄີຍອອກຈາກ|tidak akan meninggalkan|ဘယ်သောအခါမှ မထားခဲ့|haziondoki|ไม่มีการส่งข้อมูลออกนอก|lưu trữ riêng biệt trong|永远不会离开|資料不出/i;
    const permanentAuditClaims =
      /immutable audit|permanent audit|سجل مراجعة دائم|dauerhaften Prüfprotokoll|pista de auditoría permanente|piste d'audit permanente|jejak audit permanen|永続的な監査証跡|영구 감사 추적|ເສັ້ນທາງການກວດສອບຖາວອນ|jejak audit kekal|အမြဲတမ်းစာရင်းစစ်လမ်းကြောင်း|kumbukumbu ya ukaguzi ya kudumu|บันทึกการตรวจสอบถาวร|nhật ký kiểm toán vĩnh viễn|永久审计|永久稽核/i;

    for (const { code } of SUPPORTED_LANGUAGES) {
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

  it("fully localizes the public managed patient upload page copy", () => {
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
