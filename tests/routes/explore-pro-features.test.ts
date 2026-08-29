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

const mockGetLatestCompletedGuideline = vi.fn();
const mockGetHisExportStatus = vi.fn();
const mockGetHisExportResult = vi.fn();
const mockGetPatientEducationStatus = vi.fn();
const mockGetPatientEducationResult = vi.fn();
const mockScheduleHisExportJob = vi.fn();
const mockSchedulePatientEducationJob = vi.fn();
const mockGetLatestRunAllPollingSnapshot = vi.fn();
const mockResolvePatientWorkspaceAccess = vi.fn();
const mockRequirePatientWorkspaceCapability = vi.fn();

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

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  resolvePatientWorkspaceAccess: mockResolvePatientWorkspaceAccess,
  requirePatientWorkspaceCapability: mockRequirePatientWorkspaceCapability,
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
  getLatestCompletedGuideline: mockGetLatestCompletedGuideline,
  getHisExportStatus: mockGetHisExportStatus,
  getHisExportResult: mockGetHisExportResult,
  getPatientEducationStatus: mockGetPatientEducationStatus,
  getPatientEducationResult: mockGetPatientEducationResult,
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

describe("proxy explore pro features", () => {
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
    const resolveAccess = async () => {
      const { user } = await mockRequireUser();
      const allowed = Boolean(user.isProfessional);
      return {
        actor: { id: user.id, role: user.role },
        capabilities: { "professional-report.run": allowed },
        billingOwner: { userId: user.id },
      };
    };
    mockResolvePatientWorkspaceAccess.mockImplementation(resolveAccess);
    mockRequirePatientWorkspaceCapability.mockImplementation(async () => {
      const access = await resolveAccess();
      if (!access.capabilities["professional-report.run"]) {
        throw new Response(null, { status: 403 });
      }
      return access;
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
    mockGetLatestCompletedGuideline.mockResolvedValue(null);
    mockGetHisExportStatus.mockResolvedValue(null);
    mockGetHisExportResult.mockResolvedValue(null);
    mockGetPatientEducationStatus.mockResolvedValue(null);
    mockGetPatientEducationResult.mockResolvedValue(null);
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

  it("includes pro loader data for professional caregivers", async () => {
    mockGetLatestCompletedGuideline.mockResolvedValue({
      id: "guideline-job-1",
      completedAt: new Date("2026-03-18T00:00:00.000Z"),
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const result = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never)) as {
      data: {
        isProfessional: boolean;
        latestGuideline: { id: string } | null;
      };
    };

    expect(result.data.isProfessional).toBe(true);
    expect(result.data.latestGuideline?.id).toBe("guideline-job-1");
    expect(mockGetPatientGuidelineStatus).toHaveBeenCalledWith(
      "proxy-1",
      "en",
      "caregiver",
    );
    expect(mockGetLatestCompletedGuideline).toHaveBeenCalledWith(
      "proxy-1",
      "caregiver",
    );
    expect(mockGetHisExportStatus).toHaveBeenCalledWith("proxy-1");
    expect(mockGetPatientEducationStatus).toHaveBeenCalledWith("proxy-1");
    expect(mockGetLatestRunAllPollingSnapshot).toHaveBeenCalledWith("proxy-1");
  });

  it("skips pro loader lookups for non-professional caregivers", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        isProfessional: false,
      },
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const result = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never)) as {
      data: {
        isProfessional: boolean;
        latestGuideline: unknown;
      };
    };

    expect(result.data.isProfessional).toBe(false);
    expect(result.data.latestGuideline).toBeNull();
    expect(mockGetLatestCompletedGuideline).not.toHaveBeenCalled();
    expect(mockGetHisExportStatus).not.toHaveBeenCalled();
    expect(mockGetPatientEducationStatus).not.toHaveBeenCalled();
  });

  it("treats caregivers without session professional membership as non-professional", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
    });

    const { loader } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const result = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
      ),
      params: { proxyPatientId: "proxy-1" },
    } as never)) as {
      data: {
        isProfessional: boolean;
        latestGuideline: unknown;
      };
    };

    expect(result.data.isProfessional).toBe(false);
    expect(result.data.latestGuideline).toBeNull();
    expect(mockGetLatestCompletedGuideline).not.toHaveBeenCalled();
    expect(mockGetHisExportStatus).not.toHaveBeenCalled();
    expect(mockGetPatientEducationStatus).not.toHaveBeenCalled();
  });

  it("schedules HIS export from the proxy explore action", async () => {
    mockScheduleHisExportJob.mockResolvedValue("his-export-job-1");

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
        jobId: string;
      };
    };

    expect(result.data.success).toBe(true);
    expect(result.data.intent).toBe("scheduleHisExport");
    expect(result.data.jobId).toBe("his-export-job-1");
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

  it("schedules patient education from the proxy explore action", async () => {
    mockSchedulePatientEducationJob.mockResolvedValue(
      "patient-education-job-1",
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
        jobId: string;
      };
    };

    expect(result.data.success).toBe(true);
    expect(result.data.intent).toBe("schedulePatientEducation");
    expect(result.data.jobId).toBe("patient-education-job-1");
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
