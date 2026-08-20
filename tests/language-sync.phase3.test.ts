import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/user-language.server", () => ({
  setUserLanguage: vi.fn(),
}));

import { setUserLanguage } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action as languageToggleAction } from "~/routes/api/language";
import { action as languageSettingsAction } from "~/routes/settings/language";

describe("Phase 3 language sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("/api/language toggle", () => {
    it("sets a released language cookie and redirects", async () => {
      const formData = new FormData();
      formData.append("language", "en");
      formData.append("returnTo", "/dashboard");

      const request = new Request("https://polaris.test/api/language", {
        method: "POST",
        body: formData,
      });

      const response = (await languageToggleAction({
        request,
      } as never)) as Response;

      expect(response.status).toBe(302);
      expect(response.headers.get("location")).toBe("/dashboard");
      expect(response.headers.get("Set-Cookie")).toContain("__polaris_lang=");
    });

    it("sets any released non-English language cookie", async () => {
      const formData = new FormData();
      formData.append("language", "es");

      const request = new Request("https://polaris.test/api/language", {
        method: "POST",
        body: formData,
      });

      const response = (await languageToggleAction({
        request,
      } as never)) as Response;

      expect(response.status).toBe(302);
      expect(response.headers.get("Set-Cookie")).toContain("__polaris_lang=");
    });

    it("rejects invalid selections", async () => {
      const formData = new FormData();
      formData.append("language", "xx");

      const request = new Request("https://polaris.test/api/language", {
        method: "POST",
        body: formData,
      });

      await expect(
        languageToggleAction({
          request,
        } as never),
      ).rejects.toMatchObject({ init: { status: 400 } });
    });
  });

  describe("/settings/language save", () => {
    it("persists preference for patients and sets cookie", async () => {
      vi.mocked(requireUser).mockResolvedValue({
        user: { id: "patient-1", role: "patient" },
      } as never);

      const formData = new FormData();
      formData.append("language", "en");

      const request = new Request("https://polaris.test/settings/language", {
        method: "POST",
        body: formData,
      });

      const result = await languageSettingsAction({
        request,
      } as never);

      const headers = (result as { init?: ResponseInit }).init?.headers as
        | Headers
        | undefined;

      expect(setUserLanguage).toHaveBeenCalledWith("patient-1", "en");
      expect(headers?.get("Set-Cookie")).toContain("__polaris_lang=");
    });

    it("persists a released non-English preference", async () => {
      vi.mocked(requireUser).mockResolvedValue({
        user: { id: "caregiver-1", role: "caregiver_support" },
      } as never);

      const formData = new FormData();
      formData.append("language", "ja");

      const request = new Request("https://polaris.test/settings/language", {
        method: "POST",
        body: formData,
      });

      await languageSettingsAction({ request } as never);

      expect(setUserLanguage).toHaveBeenCalledWith("caregiver-1", "ja");
    });
  });
});
