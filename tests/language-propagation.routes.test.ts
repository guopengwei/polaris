import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv: vi.fn(() => ({})),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/user-language.server", () => ({
  getUserLanguagePreference: vi.fn(),
}));

vi.mock("~/lib/services/deep-search-worker.server", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/services/deep-search-worker.server")
  >("~/lib/services/deep-search-worker.server");
  return {
    ...actual,
    triggerDeepSearch: vi.fn(),
  };
});

vi.mock("~/lib/services/guideline-worker.server", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/services/guideline-worker.server")
  >("~/lib/services/guideline-worker.server");
  return {
    ...actual,
    scheduleGuidelineRecommendationJob: vi.fn(),
    scheduleGuidelineAnalysisJob: vi.fn(),
  };
});

vi.mock("~/lib/services/support-workspace-features.server", () => ({
  ensureFeatureAccess: vi.fn(),
  withAuditLog: vi.fn(),
}));

import { serializeLanguage } from "~/lib/i18n/server";
import {
  type TriggerDeepSearchResult,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import { scheduleGuidelineRecommendationJob } from "~/lib/services/guideline-worker.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import { getUserLanguagePreference } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action as supportDeepSearchAction } from "~/routes/dashboard/caregiver.$patientId/deep-search";
import { action as patientDeepSearchAction } from "~/routes/dashboard/deep-search";
import { action as patientGuidelinesAction } from "~/routes/dashboard/guidelines";

describe("Route language propagation", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);

    vi.mocked(scheduleGuidelineRecommendationJob).mockResolvedValue({
      jobId: "job-1",
      queued: true,
      cached: false,
      paymentRecordId: null,
    });

    vi.mocked(triggerDeepSearch).mockResolvedValue({
      reportId: "report-1",
      paymentRecordId: null,
    } satisfies TriggerDeepSearchResult);

    vi.mocked(ensureFeatureAccess).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
      patientId: "patient-1",
      canManage: true,
    });

    vi.mocked(withAuditLog).mockImplementation(async (_options, callback) => {
      return callback();
    });
  });

  it("patient deep-search ignores form/cookie language and uses stored preference", async () => {
    vi.mocked(getUserLanguagePreference).mockResolvedValue("es");

    const setCookie = await serializeLanguage("fr");
    const cookieHeader = setCookie.split(";")[0] ?? "";

    const formData = new FormData();
    formData.append("intent", "start-deep-search");
    formData.append("userQuery", "Find targeted therapy options for EGFR+.");
    // Intentionally contradict cookie to ensure server-side resolution wins.
    formData.append("language", "en");

    const request = new Request("https://polaris.test/dashboard/deep-search", {
      method: "POST",
      headers: { Cookie: cookieHeader },
      body: formData,
    });

    await patientDeepSearchAction({
      request,
      context: { cloudflare: { env: {} } },
    } as never);

    expect(triggerDeepSearch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ language: "es" }),
    );
  });

  it("patient guideline suggestions pass effective language to worker job scheduling", async () => {
    vi.mocked(getUserLanguagePreference).mockResolvedValue("fr");

    const setCookie = await serializeLanguage("es");
    const cookieHeader = setCookie.split(";")[0] ?? "";

    const formData = new FormData();
    formData.append("intent", "get-suggestions");

    const request = new Request("https://polaris.test/dashboard/guidelines", {
      method: "POST",
      headers: { Cookie: cookieHeader },
      body: formData,
    });

    await patientGuidelinesAction({
      request,
      context: { cloudflare: { env: {} } },
    } as never);

    expect(scheduleGuidelineRecommendationJob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ language: "fr" }),
    );
  });

  it("support deep-search falls back to requester Accept-Language when no stored preference is set", async () => {
    vi.mocked(getUserLanguagePreference).mockResolvedValue(null);

    const formData = new FormData();
    formData.append("userQuery", "Summarize recent trials for KRAS G12C.");
    formData.append("language", "en");

    const request = new Request(
      "https://polaris.test/dashboard/caregiver/patient-1/deep-search",
      {
        method: "POST",
        headers: { "accept-language": "fr-FR,fr;q=0.9,en;q=0.8" },
        body: formData,
      },
    );

    await supportDeepSearchAction({
      request,
      params: { patientId: "patient-1" },
    } as never);

    expect(triggerDeepSearch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ language: "fr" }),
    );
  });
});
