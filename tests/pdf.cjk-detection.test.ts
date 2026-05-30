import {
  containsCjkText,
  containsLaoText,
  containsMyanmarText,
} from "@workers/pdf/utils/pdfkit-renderer";
import { describe, expect, it } from "vitest";

describe("pdf script detection", () => {
  describe("cjk", () => {
    it("returns false for plain latin text", () => {
      expect(containsCjkText("Guideline analysis report")).toBe(false);
    });

    it("returns true for Chinese text", () => {
      expect(containsCjkText("根据您目前的病理和影像资料")).toBe(true);
    });

    it("returns true for Japanese text", () => {
      expect(containsCjkText("治療方針を見直してください")).toBe(true);
    });

    it("returns true for Korean text", () => {
      expect(containsCjkText("치료 계획을 조정하세요")).toBe(true);
    });
  });

  describe("lao", () => {
    it("returns false for plain latin text", () => {
      expect(containsLaoText("Guideline analysis report")).toBe(false);
    });

    it("returns true for Lao text", () => {
      expect(containsLaoText("ກະລຸນາຕອບເປັນພາສາລາວ")).toBe(true);
    });
  });

  describe("myanmar", () => {
    it("returns false for plain latin text", () => {
      expect(containsMyanmarText("Guideline analysis report")).toBe(false);
    });

    it("returns true for Myanmar text", () => {
      expect(containsMyanmarText("ကျေးဇူးပြု၍ မြန်မာဘာသာဖြင့် ဖြေကြားပါ။")).toBe(
        true,
      );
    });
  });
});
