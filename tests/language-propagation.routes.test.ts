import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv: vi.fn(() => ({})),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/user-language.server", () => ({
  getUserLanguage: vi.fn(),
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

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: vi.fn(),
}));

import { serializeLanguage } from "~/lib/i18n/server";
import {
  type TriggerDeepSearchResult,
  triggerDeepSearch,
} from "~/lib/services/deep-search-worker.server";
import {
  scheduleGuidelineAnalysisJob,
  scheduleGuidelineRecommendationJob,
} from "~/lib/services/guideline-worker.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import {
  ensureFeatureAccess,
  withAuditLog,
} from "~/lib/services/support-workspace-features.server";
import {
  getUserLanguage,
  getUserLanguagePreference,
} from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action as patientGuidelinesAction } from "~/routes/dashboard/guidelines";
import { action as managedPatientGuidelinesAction } from "~/routes/dashboard/managed-patients.$proxyPatientId/guidelines";
import { action as supportDeepSearchAction } from "~/routes/dashboard/support.patients.$patientId/deep-search";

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
    vi.mocked(scheduleGuidelineAnalysisJob).mockResolvedValue({
      jobId: "analysis-job-1",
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

    vi.mocked(resolveProxyContext).mockResolvedValue({
      proxyPatient: {
        id: "proxy-1",
        name: "Proxy Patient",
        role: "patient",
      },
      billingUserId: "caregiver-1",
    } as never);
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
      "https://polaris.test/dashboard/support/patients/patient-1/deep-search",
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

  it("managed-patient caregiver guideline analysis uses caregiver language when proxy patient has no preference", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(getUserLanguagePreference).mockImplementation(async (userId) =>
      userId === "caregiver-1" ? "zh" : null,
    );
    vi.mocked(getUserLanguage).mockResolvedValue("en" as never);

    const formData = new FormData();
    formData.append("intent", "run-analysis");
    formData.append("guidelineId", "nccn_aml_v1");

    const request = new Request(
      "https://polaris.test/dashboard/managed-patients/proxy-1/guidelines",
      {
        method: "POST",
        headers: { "accept-language": "en-US,en;q=0.9" },
        body: formData,
      },
    );

    await managedPatientGuidelinesAction({
      request,
      params: { proxyPatientId: "proxy-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(scheduleGuidelineAnalysisJob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        patientId: "proxy-1",
        audience: "caregiver",
        language: "zh",
      }),
    );
  });
});
