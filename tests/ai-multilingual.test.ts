import { describe, expect, it } from "vitest";
import {
  buildRoleAwareSystemPrompt,
  buildRoleAwareWelcomeMessage,
  getMultilingualPrompts,
} from "~/lib/assistant/prompts";
import type { UserRole } from "~/lib/constants/roles";

describe("Multilingual AI Support", () => {
  describe("getMultilingualPrompts", () => {
    it("returns English prompts for unsupported language", () => {
      const prompts = getMultilingualPrompts("unsupported");
      expect(prompts.educationalDisclaimer).toBe(
        "This information is for educational purposes only and doesn't replace professional medical advice.",
      );
    });

    it("returns Spanish prompts for 'es'", () => {
      const prompts = getMultilingualPrompts("es");
      expect(prompts.languageInstruction).toBe(
        "Por favor responde en español.",
      );
      expect(prompts.educationalDisclaimer).toBe(
        "Esta información es solo para fines educativos y no reemplaza el consejo médico profesional.",
      );
    });

    it("returns French prompts for 'fr'", () => {
      const prompts = getMultilingualPrompts("fr");
      expect(prompts.languageInstruction).toBe(
        "Veuillez répondre en français.",
      );
      expect(prompts.educationalDisclaimer).toBe(
        "Ces informations sont à des fins éducatives uniquement et ne remplacent pas les conseils médicaux professionnels.",
      );
    });

    it("returns German prompts for 'de'", () => {
      const prompts = getMultilingualPrompts("de");
      expect(prompts.languageInstruction).toBe(
        "Bitte antworten Sie auf Deutsch.",
      );
      expect(prompts.educationalDisclaimer).toBe(
        "Diese Informationen dienen nur Bildungszwecken und ersetzen keine professionellen medizinischen Ratschläge.",
      );
    });

    it("returns Chinese prompts for 'zh'", () => {
      const prompts = getMultilingualPrompts("zh");
      expect(prompts.languageInstruction).toBe("请用中文回复。");
      expect(prompts.educationalDisclaimer).toBe(
        "此信息仅供教育目的，不能替代专业医疗建议。",
      );
    });

    it("returns Traditional Chinese prompts for 'zh-Hant'", () => {
      const prompts = getMultilingualPrompts("zh-Hant");
      expect(prompts.languageInstruction).toBe("請用中文回覆。");
      expect(prompts.educationalDisclaimer).toBe(
        "此資訊僅供教育目的，不能替代專業醫療建議。",
      );
    });

    it("returns Japanese prompts for 'ja'", () => {
      const prompts = getMultilingualPrompts("ja");
      expect(prompts.languageInstruction).toBe("日本語で回答してください。");
      expect(prompts.educationalDisclaimer).toBe(
        "この情報は教育目的のみであり、専門的な医学的アドバイスに代わるものではありません。",
      );
    });

    it("returns Korean prompts for 'ko'", () => {
      const prompts = getMultilingualPrompts("ko");
      expect(prompts.languageInstruction).toBe("한국어로 답변해 주세요.");
      expect(prompts.educationalDisclaimer).toBe(
        "이 정보는 교육 목적일 뿐이며 전문적인 의료 조언을 대체할 수 없습니다.",
      );
    });

    it("returns Lao prompts for 'lo'", () => {
      const prompts = getMultilingualPrompts("lo");
      expect(prompts.languageInstruction).toBe("ກະລຸນາຕອບເປັນພາສາລາວ.");
    });

    it("returns Burmese prompts for 'my'", () => {
      const prompts = getMultilingualPrompts("my");
      expect(prompts.languageInstruction).toBe(
        "ကျေးဇူးပြု၍ မြန်မာဘာသာဖြင့် ဖြေကြားပါ။",
      );
      expect(prompts.languageInstruction).not.toContain("Lao");
    });
  });

  describe("buildRoleAwareSystemPrompt", () => {
    it("includes language instruction for Spanish", () => {
      const prompt = buildRoleAwareSystemPrompt(
        "patient" as UserRole,
        undefined,
        undefined,
        "es",
      );
      expect(prompt).toContain("Por favor responde en español.");
    });

    it("includes language instruction for French", () => {
      const prompt = buildRoleAwareSystemPrompt(
        "patient" as UserRole,
        undefined,
        undefined,
        "fr",
      );
      expect(prompt).toContain("Veuillez répondre en français.");
    });

    it("does not include language instruction for English", () => {
      const prompt = buildRoleAwareSystemPrompt(
        "patient" as UserRole,
        undefined,
        undefined,
        "en",
      );
      expect(prompt).not.toContain("Please respond in English");
    });

    it("maintains clinical terminology in English", () => {
      const prompt = buildRoleAwareSystemPrompt(
        "patient" as UserRole,
        undefined,
        undefined,
        "es",
      );
      // Check that the system prompt still contains English medical terms
      expect(prompt).toContain("health data");
      expect(prompt).toContain("medical information");
    });
  });

  describe("buildRoleAwareWelcomeMessage", () => {
    const testDate = new Date(2024, 0, 15, 12);

    it("includes language instruction in welcome message for non-English", () => {
      const message = buildRoleAwareWelcomeMessage(
        "patient" as UserRole,
        testDate,
        "es",
      );
      expect(message).toContain("Por favor responde en español.");
    });

    it("does not include language instruction for English", () => {
      const message = buildRoleAwareWelcomeMessage(
        "patient" as UserRole,
        testDate,
        "en",
      );
      expect(message).not.toContain("Please respond in English");
    });

    it("includes localized date in welcome message", () => {
      const message = buildRoleAwareWelcomeMessage(
        "patient" as UserRole,
        testDate,
        "es",
      );
      // Spanish locale 'es' should produce '15 ene 2024' or similar
      expect(message).toContain("15 ene 2024");
    });
  });
});
