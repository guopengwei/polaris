import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveProxyContext = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockRecordAiLanguageResolution = vi.fn();

const mockGetPatientGuidelineStatus = vi.fn();
const mockListDeepSearchReports = vi.fn();
const mockGetLatestTrialMatchingJob = vi.fn();
const mockListMolecularTumorBoardTasks = vi.fn();

const mockScheduleHisExportJob = vi.fn();
const mockSchedulePatientEducationJob = vi.fn();
const mockGetLatestRunAllPollingSnapshot = vi.fn();

const mockDbSelect = vi.fn();
const mockDbSelectFrom = vi.fn();
const mockDbSelectWhere = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
  isUserProfessional: (user: { isProfessional?: boolean }) =>
    Boolean(user?.isProfessional),
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: mockResolveProxyContext,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: mockGetMergedDictionary,
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: mockRecordAiLanguageResolution,
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientGuidelineStatus: mockGetPatientGuidelineStatus,
}));

vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: mockListDeepSearchReports,
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: mockGetLatestTrialMatchingJob,
  triggerTrialMatchingJob: vi.fn(),
}));

vi.mock("~/lib/services/molecular-tumor-board.server", () => ({
  listMolecularTumorBoardTasks: mockListMolecularTumorBoardTasks,
  getTumorBoardSources: vi.fn(),
  startMolecularTumorBoardTask: vi.fn(),
}));

vi.mock("~/lib/services/pro-reports.server", () => ({
  scheduleHisExportJob: mockScheduleHisExportJob,
  schedulePatientEducationJob: mockSchedulePatientEducationJob,
}));

vi.mock("~/lib/services/run-all-orchestrator.server", () => ({
  getLatestRunAllPollingSnapshot: mockGetLatestRunAllPollingSnapshot,
}));

vi.mock("~/lib/services/guideline-worker.server", () => ({
  requestGuidelineRecommendations: vi.fn(),
  scheduleGuidelineAnalysisJob: vi.fn(),
  scheduleGuidelineRecommendationJob: vi.fn(),
}));

vi.mock("~/lib/services/second-opinion-worker.server", () => ({
  scheduleSecondOpinionJob: vi.fn(),
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {
    select: mockDbSelect,
    insert: vi.fn(),
    query: {
      guidelineJobs: {
        findFirst: vi.fn(),
      },
      secondOpinionReports: {
        findFirst: vi.fn(),
      },
    },
  },
}));

vi.mock("~/routes/dashboard/explore", () => ({
  default: () => null,
  meta: () => [{ title: "Explore" }],
  resolveSecondOpinionStatus: vi.fn(() => ({
    state: "not_started",
    updatedAt: null,
  })),
  resolveUpdatedAt: vi.fn(() => null),
}));

describe("proxy explore route", () => {
  beforeEach(async () => {
    vi.clearAllMocks();

    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        isProfessional: true,
      },
    });

    mockResolveProxyContext.mockResolvedValue({
      proxyPatient: { id: "proxy-1" },
      billingUserId: "caregiver-1",
    });

    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      source: "stored_preference",
    });

    mockResolveRequestLanguage.mockResolvedValue({ language: "en" });
    mockGetMergedDictionary.mockReturnValue({
      common: {
        messages: {
          invalidRequest: "Invalid request",
        },
      },
      errors: {
        serverConfiguration: "Server configuration error",
        unexpected: "Unexpected",
      },
    });

    mockGetPatientGuidelineStatus.mockResolvedValue({
      state: "not_started",
      guidelineId: null,
      updatedAt: null,
    });
    mockListDeepSearchReports.mockResolvedValue([]);
    mockGetLatestTrialMatchingJob.mockResolvedValue(null);
    mockListMolecularTumorBoardTasks.mockResolvedValue([]);
    mockGetLatestRunAllPollingSnapshot.mockResolvedValue(null);

    mockDbSelectWhere.mockResolvedValue([{ total: 0 }]);
    mockDbSelectFrom.mockReturnValue({
      where: mockDbSelectWhere,
    });
    mockDbSelect.mockReturnValue({
      from: mockDbSelectFrom,
    });

    const { db } = await import("~/lib/database/db.server");
    vi.mocked(db.query.guidelineJobs.findFirst).mockResolvedValue(
      null as never,
    );
    vi.mocked(db.query.secondOpinionReports.findFirst).mockResolvedValue(
      null as never,
    );
  });

  it("returns the supported explore loader contract without legacy pro-report data", async () => {
    mockGetPatientGuidelineStatus.mockResolvedValue({
      state: "completed",
      guidelineId: "guideline-job-1",
      updatedAt: "2026-03-18T00:00:00.000Z",
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );
    const result = await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never);

    expect(result.data.guidelineStatus).toEqual({
      state: "completed",
      guidelineId: "guideline-job-1",
      updatedAt: "2026-03-18T00:00:00.000Z",
    });
    expect(result.data.deepSearch).toEqual({
      latestReport: null,
      reportCount: 0,
    });
    expect(result.data.trials).toEqual({ job: null, updatedAt: null });
    expect(result.data.molecularTumorBoard).toEqual({ latestTask: null });
    expect(result.data.secondOpinion).toEqual({
      state: "not_started",
      updatedAt: null,
    });
    expect(result.data.language).toBe("en");
    expect(result.data.latestRunAll).toBeNull();
    expect(result.data).not.toHaveProperty("isProfessional");
    expect(result.data).not.toHaveProperty("latestGuideline");
    expect(result.data).not.toHaveProperty("hisExportJob");
    expect(result.data).not.toHaveProperty("patientEducationJob");
    expect(mockGetPatientGuidelineStatus).toHaveBeenCalledWith(
      "proxy-1",
      "en",
      "caregiver",
    );
    expect(mockGetLatestRunAllPollingSnapshot).toHaveBeenCalledWith("proxy-1");
  });

  it("keeps supported explore tools available without professional membership", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );
    const result = await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never);

    expect(result.data.guidelineStatus.state).toBe("not_started");
    expect(result.data.deepSearch.reportCount).toBe(0);
    expect(result.data).not.toHaveProperty("hisExportJob");
    expect(result.data).not.toHaveProperty("patientEducationJob");
    expect(mockGetPatientGuidelineStatus).toHaveBeenCalledWith(
      "proxy-1",
      "en",
      "caregiver",
    );
  });

  it("returns the HIS release-gate failure from the proxy explore action", async () => {
    mockScheduleHisExportJob.mockRejectedValue(
      new Error("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE"),
    );

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "scheduleHisExport");
    formData.set("guidelineJobId", "guideline-job-1");

    const result = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId: "proxy-1" },
      context: { cloudflare: { env: {} } },
    } as never)) as {
      data: {
        success: boolean;
        intent: string;
        error: string;
      };
    };

    expect(result.data.success).toBe(false);
    expect(result.data.intent).toBe("scheduleHisExport");
    expect(result.data.error).toBe(
      "HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE",
    );
    expect(mockScheduleHisExportJob).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        patientId: "proxy-1",
        userId: "caregiver-1",
        userRole: "caregiver_support",
        language: "en",
        guidelineJobId: "guideline-job-1",
        audience: "caregiver",
      }),
    );
  });

  it("returns the patient-education release-gate failure from the proxy explore action", async () => {
    mockSchedulePatientEducationJob.mockRejectedValue(
      new Error("PATIENT_EDUCATION_REQUIRES_CLINICIAN_RELEASE_GATE"),
    );

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "schedulePatientEducation");

    const result = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId: "proxy-1" },
      context: { cloudflare: { env: {} } },
    } as never)) as {
      data: {
        success: boolean;
        intent: string;
        error: string;
      };
    };

    expect(result.data.success).toBe(false);
    expect(result.data.intent).toBe("schedulePatientEducation");
    expect(result.data.error).toBe(
      "PATIENT_EDUCATION_REQUIRES_CLINICIAN_RELEASE_GATE",
    );
    expect(mockSchedulePatientEducationJob).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        patientId: "proxy-1",
        userId: "caregiver-1",
        userRole: "caregiver_support",
        language: "en",
      }),
    );
  });
});
