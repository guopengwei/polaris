import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
  getCurrentUser: vi.fn(),
}));

vi.mock("~/lib/services/patient-language.server", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/services/patient-language.server")
  >("~/lib/services/patient-language.server");
  return {
    ...actual,
    setPatientLanguage: vi.fn(),
  };
});

vi.mock("~/lib/database/db.server", () => ({
  db: {
    query: {
      patientProfiles: {
        findFirst: vi.fn(),
      },
      patientCaregivers: {
        findMany: vi.fn(),
      },
    },
  },
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getAssistantSummary: vi.fn(),
}));

import { db } from "~/lib/database/db.server";
import { getAssistantSummary } from "~/lib/services/patient-dashboard.server";
import { setPatientLanguage } from "~/lib/services/patient-language.server";
import { getCurrentUser, requireUser } from "~/middlewares/auth-guard";
import { action as languageToggleAction } from "~/routes/api/language";
import { loader as dashboardLoader } from "~/routes/dashboard/layout";
import { action as languageSettingsAction } from "~/routes/settings/language";

describe("Phase 3 language sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("/api/language toggle", () => {
    it("persists preference for authenticated patients", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: "patient-1",
        role: "patient",
      } as never);

      const formData = new FormData();
      formData.append("language", "es");
      formData.append("returnTo", "/dashboard");

      const request = new Request("https://polaris.test/api/language", {
        method: "POST",
        body: formData,
      });

      const response = (await languageToggleAction({
        request,
      } as never)) as Response;

      expect(setPatientLanguage).toHaveBeenCalledWith("patient-1", "es");
      expect(response.status).toBe(302);
      expect(response.headers.get("location")).toBe("/dashboard");
      expect(response.headers.get("Set-Cookie")).toContain("__polaris_lang=");
    });

    it("does not persist for non-patient roles but still sets cookie", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue({
        id: "caregiver-1",
        role: "caregiver_support",
      } as never);

      const formData = new FormData();
      formData.append("language", "fr");

      const request = new Request("https://polaris.test/api/language", {
        method: "POST",
        body: formData,
      });

      const response = (await languageToggleAction({
        request,
      } as never)) as Response;

      expect(setPatientLanguage).not.toHaveBeenCalled();
      expect(response.headers.get("Set-Cookie")).toContain("__polaris_lang=");
    });

    it("works anonymously without throwing", async () => {
      vi.mocked(getCurrentUser).mockResolvedValue(null);

      const formData = new FormData();
      formData.append("language", "de");

      const request = new Request("https://polaris.test/api/language", {
        method: "POST",
        body: formData,
      });

      const response = (await languageToggleAction({
        request,
      } as never)) as Response;

      expect(setPatientLanguage).not.toHaveBeenCalled();
      expect(response.status).toBe(302);
      expect(response.headers.get("Set-Cookie")).toContain("__polaris_lang=");
    });
  });

  describe("/settings/language save", () => {
    it("sets cookie and persists for patients", async () => {
      vi.mocked(requireUser).mockResolvedValue({
        user: { id: "patient-1", role: "patient" },
      } as never);

      const formData = new FormData();
      formData.append("language", "zh");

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

      expect(setPatientLanguage).toHaveBeenCalledWith("patient-1", "zh");
      expect(headers?.get("Set-Cookie")).toContain("__polaris_lang=");
    });

    it("sets cookie but does not persist for caregivers", async () => {
      vi.mocked(requireUser).mockResolvedValue({
        user: { id: "caregiver-1", role: "caregiver_support" },
      } as never);

      const formData = new FormData();
      formData.append("language", "ja");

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

      expect(setPatientLanguage).not.toHaveBeenCalled();
      expect(headers?.get("Set-Cookie")).toContain("__polaris_lang=");
    });
  });

  describe("patient dashboard language seeding", () => {
    it("seeds stored preference from Accept-Language when missing and sets cookie", async () => {
      vi.mocked(requireUser).mockResolvedValue({
        user: { id: "patient-1", role: "patient" },
      } as never);

      vi.mocked(db.query.patientProfiles.findFirst).mockResolvedValue({
        patientId: "patient-1",
        preferredLanguage: null,
      } as never);

      vi.mocked(db.query.patientCaregivers.findMany).mockResolvedValue(
        [] as never,
      );

      vi.mocked(getAssistantSummary).mockResolvedValue(null as never);

      const request = new Request("https://polaris.test/dashboard", {
        headers: { "accept-language": "es-ES,es;q=0.9" },
      });

      const result = await dashboardLoader({
        request,
      } as never);

      const headers = (result as { init?: ResponseInit }).init?.headers as
        | Headers
        | undefined;

      expect(setPatientLanguage).toHaveBeenCalledWith("patient-1", "es");
      expect(headers?.get("Set-Cookie")).toContain("__polaris_lang=");
    });

    it("sets cookie to stored preference on new devices without overriding it", async () => {
      vi.mocked(requireUser).mockResolvedValue({
        user: { id: "patient-1", role: "patient" },
      } as never);

      vi.mocked(db.query.patientProfiles.findFirst).mockResolvedValue({
        patientId: "patient-1",
        preferredLanguage: "fr",
      } as never);

      vi.mocked(db.query.patientCaregivers.findMany).mockResolvedValue(
        [] as never,
      );

      vi.mocked(getAssistantSummary).mockResolvedValue(null as never);

      const request = new Request("https://polaris.test/dashboard", {
        headers: { "accept-language": "es-ES,es;q=0.9" },
      });

      const result = await dashboardLoader({
        request,
      } as never);

      const headers = (result as { init?: ResponseInit }).init?.headers as
        | Headers
        | undefined;

      expect(setPatientLanguage).not.toHaveBeenCalled();
      expect(headers?.get("Set-Cookie")).toContain("__polaris_lang=");
    });
  });
});
