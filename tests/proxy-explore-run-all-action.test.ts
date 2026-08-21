import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockResolveProxyContext = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockRecordAiLanguageResolution = vi.fn();
const mockGetTumorBoardSources = vi.fn();
const mockStartProxyPatientRunAll = vi.fn();
const mockRecoverRunAllDispatches = vi.fn();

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

vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: vi.fn(),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientGuidelineStatus: vi.fn(),
}));

vi.mock("~/lib/services/molecular-tumor-board.server", () => ({
  listMolecularTumorBoardTasks: vi.fn(),
  getTumorBoardSources: mockGetTumorBoardSources,
}));

vi.mock("~/lib/services/run-all-orchestrator.server", () => ({
  getLatestRunAllPollingSnapshot: vi.fn(),
  startProxyPatientRunAll: mockStartProxyPatientRunAll,
  recoverRunAllDispatches: mockRecoverRunAllDispatches,
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {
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

    mockStartProxyPatientRunAll.mockResolvedValue({
      success: true,
      runId: "run-all-1",
      startedTools: ["guidelineRecommendation"],
      skippedTools: [],
    });
    mockRecoverRunAllDispatches.mockResolvedValue(undefined);
  });

  async function submitRunAll(
    options: {
      env?: Record<string, unknown>;
      waitUntil?: (promise: Promise<unknown>) => void;
      intent?: "run-all" | "resolve-primary-condition";
      patientSnapshotId?: string;
      primaryConditionLabel?: string;
    } = {},
  ) {
    const { action } = await import(
      "~/routes/dashboard/managed-patients.$proxyPatientId/explore"
    );
    const env = options.env ?? { ENVIRONMENT: "test" };
    const waitUntil = options.waitUntil ?? vi.fn();
    const formData = new FormData();
    formData.set("intent", options.intent ?? "run-all");
    if (options.patientSnapshotId) {
      formData.set("patientSnapshotId", options.patientSnapshotId);
    }
    if (options.primaryConditionLabel) {
      formData.set("primaryConditionLabel", options.primaryConditionLabel);
    }

    const result = await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-1/explore",
        {
          method: "POST",
          body: formData,
        },
      ),
      params: { proxyPatientId: "proxy-1" },
      context: {
        cloudflare: {
          env,
          ctx: { waitUntil },
        },
      },
    } as never);

    return { result, env, waitUntil };
  }

  it("starts proxy patient run-all through the recoverable orchestrator", async () => {
    const waitUntil = vi.fn();
    const { result, env } = (await submitRunAll({ waitUntil })) as {
      result: {
        data: {
          success: boolean;
          runAllRunId: string;
          guidelineId: string | null;
          recommendationJobId: string | null;
          failedTools: string[];
          startedTools: string[];
        };
      };
      env: Record<string, unknown>;
    };

    expect(result.data).toEqual({
      success: true,
      intent: "run-all",
      runAllRunId: "run-all-1",
      guidelineId: null,
      recommendationJobId: null,
      failedTools: [],
      startedTools: ["guidelineRecommendation"],
    });
    expect(mockGetTumorBoardSources).toHaveBeenCalledWith("proxy-1");
    expect(mockStartProxyPatientRunAll).toHaveBeenCalledWith(env, {
      patientId: "proxy-1",
      requestedBy: "caregiver-1",
      billingUserId: "caregiver-1",
      userRole: "caregiver_support",
      language: "en",
      sources: expect.objectContaining({
        pathologyReport: expect.objectContaining({
          documentId: "pathology-doc",
        }),
        genomicsReport: expect.objectContaining({
          documentId: "genomics-doc",
        }),
      }),
    });
    expect(mockRecoverRunAllDispatches).toHaveBeenCalledWith(env);
    expect(waitUntil).toHaveBeenCalledWith(expect.any(Promise));
  });

  it("returns 402 with credit fields when the orchestrator requires payment", async () => {
    mockStartProxyPatientRunAll.mockResolvedValueOnce({
      success: false,
      error: "payment_required",
      creditBalance: 2,
      freeTrialRemaining: 1,
    });
    const { result, waitUntil } = (await submitRunAll()) as {
      result: {
        init?: { status?: number };
        data: {
          success: boolean;
          error: string;
          creditBalance?: number;
          freeTrialRemaining?: number;
        };
      };
      waitUntil: ReturnType<typeof vi.fn>;
    };

    expect(result.init?.status).toBe(402);
    expect(result.data).toEqual({
      success: false,
      intent: "run-all",
      error: "payment_required",
      creditBalance: 2,
      freeTrialRemaining: 1,
    });
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it("returns 409 when an active run already exists", async () => {
    mockStartProxyPatientRunAll.mockResolvedValueOnce({
      success: false,
      error: "active_run_exists",
    });
    const { result, waitUntil } = (await submitRunAll()) as {
      result: {
        init?: { status?: number };
        data: { success: boolean; error: string };
      };
      waitUntil: ReturnType<typeof vi.fn>;
    };

    expect(result.init?.status).toBe(409);
    expect(result.data).toEqual({
      success: false,
      intent: "run-all",
      error: "active_run_exists",
    });
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it("returns tied primary conditions for caregiver selection", async () => {
    mockStartProxyPatientRunAll.mockResolvedValueOnce({
      success: false,
      error: "primary_condition_ambiguous",
      patientSnapshotId: "snapshot-1",
      conditionCandidates: [
        { label: "Lung cancer" },
        { label: "Breast cancer" },
      ],
    });
    const { result, waitUntil } = (await submitRunAll()) as {
      result: {
        init?: { status?: number };
        data: {
          success: boolean;
          error: string;
          patientSnapshotId: string;
          conditionCandidates: Array<{ label: string }>;
        };
      };
      waitUntil: ReturnType<typeof vi.fn>;
    };

    expect(result.init?.status).toBe(409);
    expect(result.data).toEqual({
      success: false,
      intent: "run-all",
      error: "primary_condition_ambiguous",
      patientSnapshotId: "snapshot-1",
      conditionCandidates: [
        { label: "Lung cancer" },
        { label: "Breast cancer" },
      ],
    });
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it("validates a caregiver condition choice through the orchestrator", async () => {
    await submitRunAll({
      intent: "resolve-primary-condition",
      patientSnapshotId: "snapshot-1",
      primaryConditionLabel: "Breast cancer",
    });

    expect(mockStartProxyPatientRunAll).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        primaryConditionSelection: {
          patientSnapshotId: "snapshot-1",
          label: "Breast cancer",
        },
      }),
    );
  });

  it("returns 500 when the orchestrator reports a server error", async () => {
    mockStartProxyPatientRunAll.mockResolvedValueOnce({
      success: false,
      error: "server_error",
    });
    const { result, waitUntil } = (await submitRunAll()) as {
      result: {
        init?: { status?: number };
        data: { success: boolean; error: string };
      };
      waitUntil: ReturnType<typeof vi.fn>;
    };

    expect(result.init?.status).toBe(500);
    expect(result.data).toEqual({
      success: false,
      intent: "run-all",
      error: "server_error",
    });
    expect(waitUntil).not.toHaveBeenCalled();
  });
});
