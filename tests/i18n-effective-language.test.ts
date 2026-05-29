import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/services/user-language.server", () => ({
  getUserLanguagePreference: vi.fn(),
}));

import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { resolveRequestLanguage, serializeLanguage } from "~/lib/i18n/server";
import { getUserLanguagePreference } from "~/lib/services/user-language.server";

describe("i18n effective AI language", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("resolveRequestLanguage", () => {
    it("uses url language override when provided and sets a cookie", async () => {
      const request = new Request("https://polaris.test/?lang=es");
      const result = await resolveRequestLanguage(request);

      expect(result.language).toBe("es");
      expect(result.source).toBe("url");
      expect(result.setCookie).toContain("__polaris_lang=");
    });

    it("uses cookie language when present", async () => {
      const setCookie = await serializeLanguage("fr");
      const cookieHeader = setCookie.split(";")[0] ?? "";

      const request = new Request("https://polaris.test/", {
        headers: { Cookie: cookieHeader },
      });
      const result = await resolveRequestLanguage(request);

      expect(result.language).toBe("fr");
      expect(result.source).toBe("cookie");
    });

    it("uses Accept-Language for Swahili when supported", async () => {
      const request = new Request("https://polaris.test/", {
        headers: { "accept-language": "sw-KE,sw;q=0.9,en;q=0.8" },
      });
      const result = await resolveRequestLanguage(request);

      expect(result.language).toBe("sw");
      expect(result.source).toBe("header");
    });

    it("respects q-values in Accept-Language ordering", async () => {
      const request = new Request("https://polaris.test/", {
        headers: { "accept-language": "en-US;q=0.7,fr-FR;q=0.9,es-ES;q=0.8" },
      });
      const result = await resolveRequestLanguage(request);

      expect(result.language).toBe("fr");
      expect(result.source).toBe("header");
    });

    it("resolves Lao and Burmese aliases", async () => {
      const requestLao = new Request("https://polaris.test/", {
        headers: { "accept-language": "lo-LA,lo;q=0.9" },
      });
      const resultLao = await resolveRequestLanguage(requestLao);
      expect(resultLao.language).toBe("lo");

      const requestBurmese = new Request("https://polaris.test/", {
        headers: { "accept-language": "my-MM,my;q=0.9" },
      });
      const resultBurmese = await resolveRequestLanguage(requestBurmese);
      expect(resultBurmese.language).toBe("my");
    });

    it("maps weighted Traditional Chinese aliases correctly", async () => {
      const request = new Request("https://polaris.test/", {
        headers: { "accept-language": "zh-CN;q=0.5,zh-HK;q=0.9,en;q=0.8" },
      });
      const result = await resolveRequestLanguage(request);

      expect(result.language).toBe("zh-Hant");
      expect(result.source).toBe("header");
    });

    it("falls back to default language when Accept-Language is unsupported", async () => {
      const request = new Request("https://polaris.test/", {
        headers: { "accept-language": "xx-YY,xx;q=0.9" },
      });
      const result = await resolveRequestLanguage(request);

      expect(result.language).toBe("en");
      expect(result.source).toBe("default");
    });
  });

  describe("resolveEffectiveAiLanguage", () => {
    it("uses stored preference when available (ignores url override)", async () => {
      vi.mocked(getUserLanguagePreference).mockResolvedValue("fr");

      const request = new Request("https://polaris.test/?lang=es");
      const language = await resolveEffectiveAiLanguage({
        request,
        user: { id: "user-1", role: "patient" },
      });

      expect(language).toBe("fr");
      expect(getUserLanguagePreference).toHaveBeenCalledWith("user-1");
    });

    it("uses stored preference when available (ignores cookie override)", async () => {
      vi.mocked(getUserLanguagePreference).mockResolvedValue("es");

      const setCookie = await serializeLanguage("fr");
      const cookieHeader = setCookie.split(";")[0] ?? "";
      const request = new Request("https://polaris.test/", {
        headers: { Cookie: cookieHeader },
      });

      const language = await resolveEffectiveAiLanguage({
        request,
        user: { id: "user-1", role: "caregiver_support" },
      });

      expect(language).toBe("es");
      expect(getUserLanguagePreference).toHaveBeenCalledWith("user-1");
    });

    it("falls back to request-derived language when no stored preference is set", async () => {
      vi.mocked(getUserLanguagePreference).mockResolvedValue(null);

      const request = new Request("https://polaris.test/", {
        headers: { "accept-language": "es-ES,es;q=0.9" },
      });

      const language = await resolveEffectiveAiLanguage({
        request,
        user: { id: "user-1", role: "patient" },
      });

      expect(language).toBe("es");
    });

    it("falls back to request-derived language when no stored preference is set (url)", async () => {
      vi.mocked(getUserLanguagePreference).mockResolvedValue(null);

      const request = new Request("https://polaris.test/?lang=es");
      const language = await resolveEffectiveAiLanguage({
        request,
        user: { id: "user-1", role: "caregiver_support" },
      });

      expect(language).toBe("es");
      expect(getUserLanguagePreference).toHaveBeenCalledWith("user-1");
    });
  });
});
