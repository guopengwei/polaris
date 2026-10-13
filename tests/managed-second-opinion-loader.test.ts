import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockResolveProxyContext = vi.fn();
const mockFetchSecondOpinionReports = vi.fn();
const mockFetchSecondOpinionJobs = vi.fn();
const mockFetchSelectedGuidelineId = vi.fn();
const mockGetProxyPatientName = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => ({
    common: { messages: { invalidRequest: "Invalid request" } },
    dashboard: {
      secondOpinionPage: { metaTitle: "Independent Second Opinion" },
    },
  }),
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: mockResolveProxyContext,
  getProxyPatientName: mockGetProxyPatientName,
}));

vi.mock("~/lib/queries/second-opinion.server", () => ({
  fetchSecondOpinionReports: mockFetchSecondOpinionReports,
  fetchSecondOpinionJobs: mockFetchSecondOpinionJobs,
  fetchSelectedGuidelineId: mockFetchSelectedGuidelineId,
}));

vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv: () => ({}),
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {
    select: () => {
      const builder = {
        from: () => builder,
        where: () => builder,
        orderBy: () => builder,
        limit: () => Promise.resolve([]),
      };
      return builder;
    },
  },
}));

describe("managed second-opinion loader disclosure boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    });
    mockResolveRequestLanguage.mockResolvedValue({ language: "en" });
    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      source: "request",
    });
    mockResolveProxyContext.mockResolvedValue({
      proxyPatient: { id: "patient-1" },
    });
    mockFetchSecondOpinionReports.mockResolvedValue([]);
    mockFetchSecondOpinionJobs.mockResolvedValue([]);
    mockFetchSelectedGuidelineId.mockResolvedValue(null);
    mockGetProxyPatientName.mockResolvedValue("Managed Patient");
  });

  it("requests candid details only after caregiver ownership is authorized", async () => {
    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/second-opinion"
    );

    await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/patient-1/second-opinion",
      ),
      params: { proxyPatientId: "patient-1" },
    } as never);

    expect(mockResolveProxyContext).toHaveBeenCalledWith(
      "caregiver-1",
      "patient-1",
    );
    expect(mockFetchSecondOpinionReports).toHaveBeenCalledWith("patient-1", {
      language: "en",
      includeCandidAssessment: true,
    });
    expect(mockFetchSecondOpinionJobs).toHaveBeenCalledWith("patient-1", {
      language: "en",
      includeCandidAssessment: true,
    });
    const authorizationOrder =
      mockResolveProxyContext.mock.invocationCallOrder[0];
    const reportQueryOrder =
      mockFetchSecondOpinionReports.mock.invocationCallOrder[0];
    expect(authorizationOrder).toBeTypeOf("number");
    expect(reportQueryOrder).toBeTypeOf("number");
    if (authorizationOrder === undefined || reportQueryOrder === undefined) {
      throw new Error("Expected authorization and report query calls");
    }
    expect(authorizationOrder).toBeLessThan(reportQueryOrder);
  });

  it("does not query reports when caregiver ownership is denied", async () => {
    mockResolveProxyContext.mockRejectedValue(
      new Response("proxy_patient_access_denied", { status: 403 }),
    );

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/second-opinion"
    );

    await expect(
      loader({
        request: new Request(
          "https://polaris.test/dashboard/managed-patients/patient-1/second-opinion",
        ),
        params: { proxyPatientId: "patient-1" },
      } as never),
    ).rejects.toMatchObject({ status: 403 });

    expect(mockFetchSecondOpinionReports).not.toHaveBeenCalled();
    expect(mockFetchSecondOpinionJobs).not.toHaveBeenCalled();
    expect(mockFetchSelectedGuidelineId).not.toHaveBeenCalled();
  });
});

vi.mock("~/lib/services/patient-snapshot-read.server", () => ({
  getLatestPatientSnapshot: vi.fn(async () => undefined),
}));
