import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockResolveProxyContext = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockRecordAiLanguageResolution = vi.fn();

const mockScheduleGuidelineRecommendationJob = vi.fn();
const mockRequestGuidelineRecommendations = vi.fn();
const mockScheduleGuidelineAnalysisJob = vi.fn();
const mockScheduleSecondOpinionJob = vi.fn();
const mockTriggerTrialMatchingJob = vi.fn();
const mockGetTumorBoardSources = vi.fn();
const mockStartMolecularTumorBoardTask = vi.fn();
const mockDbInsert = vi.fn();
const mockDbInsertValues = vi.fn();
const mockDbInsertOnConflictDoUpdate = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: mockGetMergedDictionary,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: mockRecordAiLanguageResolution,
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: mockResolveProxyContext,
}));

vi.mock("~/lib/services/guideline-worker.server", () => ({
  scheduleGuidelineRecommendationJob: mockScheduleGuidelineRecommendationJob,
  requestGuidelineRecommendations: mockRequestGuidelineRecommendations,
  scheduleGuidelineAnalysisJob: mockScheduleGuidelineAnalysisJob,
}));

vi.mock("~/lib/services/second-opinion-worker.server", () => ({
  scheduleSecondOpinionJob: mockScheduleSecondOpinionJob,
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: vi.fn(),
  triggerTrialMatchingJob: mockTriggerTrialMatchingJob,
}));

vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: vi.fn(),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientGuidelineStatus: vi.fn(),
}));

vi.mock("~/lib/services/molecular-tumor-board.server", () => ({
  listMolecularTumorBoardTasks: vi.fn(),
  getTumorBoardSources: mockGetTumorBoardSources,
  startMolecularTumorBoardTask: mockStartMolecularTumorBoardTask,
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {
    insert: mockDbInsert,
    select: vi.fn(),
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

describe("proxy explore run-all action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDbInsertOnConflictDoUpdate.mockResolvedValue(undefined);
    mockDbInsertValues.mockReturnValue({
      onConflictDoUpdate: mockDbInsertOnConflictDoUpdate,
    });
    mockDbInsert.mockReturnValue({
      values: mockDbInsertValues,
    });

    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
      },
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

    mockResolveProxyContext.mockResolvedValue({
      proxyPatient: { id: "proxy-1" },
      billingUserId: "caregiver-1",
    });

    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      source: "stored_preference",
    });

    mockScheduleGuidelineAnalysisJob.mockResolvedValue({
      jobId: "guideline-analysis-job",
      queued: true,
      cached: false,
      paymentRecordId: null,
    });

    mockScheduleSecondOpinionJob.mockResolvedValue({
      jobId: "second-opinion-job",
      queued: true,
      cached: false,
      paymentRecordId: null,
    });

    mockTriggerTrialMatchingJob.mockResolvedValue({
      jobId: "trial-matching-job",
      paymentRecordId: null,
    });

    mockGetTumorBoardSources.mockResolvedValue({
      pathologyReport: {
        documentId: "pathology-doc",
        title: "Pathology",
        documentType: "pathology",
        uploadedAt: null,
        updatedAt: null,
        extractedText: "Pathology findings",
      },
      genomicsReport: {
        documentId: "genomics-doc",
        title: "Genomics",
        documentType: "genomics",
        uploadedAt: null,
        updatedAt: null,
        extractedText: "Genomic findings",
      },
    });

    mockStartMolecularTumorBoardTask.mockResolvedValue({
      taskId: "mtb-task",
      status: "queued",
      cached: false,
    });
  });

  it("starts all analyses using the first recommended guideline", async () => {
    mockScheduleGuidelineRecommendationJob.mockResolvedValue({
      jobId: "recommendation-job",
      queued: false,
      cached: true,
      paymentRecordId: null,
      result: {
        recommendations: [
          {
            guidelineId: "nccn_nsclc_v1",
            rationale: "Matches stage and biomarkers",
            confidence: 0.92,
          },
        ],
      },
    });

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "run-all");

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
        guidelineId: string;
        failedTools: string[];
      };
    };

    expect(result.data.success).toBe(true);
    expect(result.data.guidelineId).toBe("nccn_nsclc_v1");
    expect(result.data.failedTools).toEqual([]);
    expect(mockDbInsert).toHaveBeenCalledOnce();
    expect(mockDbInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "proxy-1",
        selectedGuidelineId: "nccn_nsclc_v1",
        selectedAt: expect.any(Date),
        updatedAt: expect.any(Date),
      }),
    );
    expect(mockDbInsertOnConflictDoUpdate).toHaveBeenCalledOnce();

    expect(mockScheduleGuidelineRecommendationJob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        patientId: "proxy-1",
        userId: "caregiver-1",
        userRole: "caregiver_support",
        language: "en",
        limit: 1,
      }),
    );

    expect(mockScheduleGuidelineAnalysisJob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        patientId: "proxy-1",
        guidelineId: "nccn_nsclc_v1",
        audience: "caregiver",
      }),
    );

    expect(mockScheduleSecondOpinionJob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        patientId: "proxy-1",
        guidelineId: "nccn_nsclc_v1",
      }),
    );

    expect(mockTriggerTrialMatchingJob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        patientId: "proxy-1",
        requestedBy: "caregiver-1",
        userRole: "caregiver_support",
        language: "en",
      }),
    );

    expect(mockStartMolecularTumorBoardTask).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        patientId: "proxy-1",
        billingUserId: "caregiver-1",
        userRole: "caregiver_support",
        language: "en",
      }),
    );
  });

  it("returns failed tools when only part of run-all start fails", async () => {
    mockScheduleGuidelineRecommendationJob.mockResolvedValue({
      jobId: "recommendation-job",
      queued: false,
      cached: true,
      paymentRecordId: null,
      result: {
        recommendations: [
          {
            guidelineId: "nccn_colon_v1",
            rationale: "Best overall fit",
            confidence: 0.83,
          },
        ],
      },
    });
    mockTriggerTrialMatchingJob.mockRejectedValue(
      new Error("trial queue unavailable"),
    );

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "run-all");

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
        failedTools: string[];
      };
    };

    expect(result.data.success).toBe(true);
    expect(result.data.failedTools).toEqual(["trials"]);
  });

  it("falls back to direct recommendation lookup when queued recommendation has no payload", async () => {
    mockScheduleGuidelineRecommendationJob.mockResolvedValue({
      jobId: "recommendation-job",
      queued: true,
      cached: false,
      paymentRecordId: "payment-1",
    });

    mockRequestGuidelineRecommendations.mockResolvedValue({
      patientId: "proxy-1",
      contextHash: "hash-1",
      recommendations: [
        {
          guidelineId: "nccn_breast_v2",
          rationale: "Strong phenotype match",
          confidence: 0.88,
        },
      ],
    });

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "run-all");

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
        guidelineId: string;
      };
    };

    expect(result.data.success).toBe(true);
    expect(result.data.guidelineId).toBe("nccn_breast_v2");

    expect(mockRequestGuidelineRecommendations).toHaveBeenCalledWith(
      expect.anything(),
      "proxy-1",
      expect.objectContaining({
        language: "en",
        limit: 1,
      }),
    );
  });

  it("returns 422 when no recommendation can be resolved", async () => {
    mockScheduleGuidelineRecommendationJob.mockResolvedValue({
      jobId: "recommendation-job",
      queued: true,
      cached: false,
      paymentRecordId: "payment-1",
    });

    mockRequestGuidelineRecommendations.mockResolvedValue({
      patientId: "proxy-1",
      contextHash: "hash-1",
      recommendations: [],
    });

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "run-all");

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
      init?: { status?: number };
      data: { success: boolean; error: string };
    };

    expect(result.init?.status).toBe(422);
    expect(result.data.success).toBe(false);
    expect(result.data.error).toBe("no_recommendations");

    expect(mockScheduleGuidelineAnalysisJob).not.toHaveBeenCalled();
    expect(mockScheduleSecondOpinionJob).not.toHaveBeenCalled();
    expect(mockTriggerTrialMatchingJob).not.toHaveBeenCalled();
    expect(mockStartMolecularTumorBoardTask).not.toHaveBeenCalled();
  });

  it("returns 500 when all downstream analysis starts fail", async () => {
    mockScheduleGuidelineRecommendationJob.mockResolvedValue({
      jobId: "recommendation-job",
      queued: false,
      cached: true,
      paymentRecordId: null,
      result: {
        recommendations: [
          {
            guidelineId: "nccn_breast_v2",
            rationale: "Strong phenotype match",
            confidence: 0.88,
          },
        ],
      },
    });
    mockScheduleGuidelineAnalysisJob.mockRejectedValue(
      new Error("guideline analysis failed"),
    );
    mockScheduleSecondOpinionJob.mockRejectedValue(
      new Error("second opinion failed"),
    );
    mockTriggerTrialMatchingJob.mockRejectedValue(new Error("trials failed"));
    mockStartMolecularTumorBoardTask.mockRejectedValue(new Error("mtb failed"));

    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );

    const formData = new FormData();
    formData.set("intent", "run-all");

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
      init?: { status?: number };
      data: {
        success: boolean;
        error: string;
        failedTools: string[];
      };
    };

    expect(result.init?.status).toBe(500);
    expect(result.data.success).toBe(false);
    expect(result.data.error).toBe("run_all_failed");
    expect(result.data.failedTools).toEqual([
      "guidelineAnalysis",
      "secondOpinion",
      "trials",
      "molecularTumorBoard",
    ]);
  });
});
