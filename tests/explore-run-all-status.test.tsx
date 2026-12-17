import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "~/lib/i18n/locales/en";

const mockUseLoaderData = vi.fn();
const mockUseActionData = vi.fn();
const mockUseNavigation = vi.fn();
const mockUseParams = vi.fn();
const mockRevalidate = vi.fn();
const mockPollingLoad = vi.fn();
const mockHandlePollingSignature = vi.fn();
const { mockToastError, mockToastInfo, mockToastSuccess, mockToastWarning } =
  vi.hoisted(() => ({
    mockToastError: vi.fn(),
    mockToastInfo: vi.fn(),
    mockToastSuccess: vi.fn(),
    mockToastWarning: vi.fn(),
  }));

vi.mock("sonner", () => ({
  toast: {
    error: mockToastError,
    info: mockToastInfo,
    success: mockToastSuccess,
    warning: mockToastWarning,
  },
}));

vi.mock("react-router", () => ({
  data: (payload: unknown, init?: ResponseInit) => ({ data: payload, init }),
  redirect: (to: string) => {
    throw new Response(null, { status: 302, headers: { Location: to } });
  },
  Form: ({ children }: { children: ReactNode }) => <form>{children}</form>,
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  href: (to: string, params?: Record<string, string>) =>
    params
      ? Object.entries(params).reduce(
          (path, [key, value]) => path.replace(`:${key}`, value),
          to,
        )
      : to,
  useActionData: () => mockUseActionData(),
  useLoaderData: () => mockUseLoaderData(),
  useNavigation: () => mockUseNavigation(),
  useParams: () => mockUseParams(),
  useRevalidator: () => ({
    revalidate: mockRevalidate,
    state: "idle",
  }),
}));

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en", direction: "ltr" }),
  useTranslations: () => ({
    attention: en.attention,
    common: {
      reportPdfActions: en.common.reportPdfActions,
      messages: {
        pleaseTryAgain: "Please try again",
      },
      reports: {
        fields: {
          trials: "Trials",
        },
      },
      status: {
        pending: "Pending",
        processing: "Processing",
      },
    },
    dashboard: {
      explore: {
        pageTitle: "Explore",
        pageDescription: "Explore tools",
        openTool: "Open",
        runAll: {
          title: "Run all analyses",
          description: "Start analyses together.",
          button: "Run all",
          running: "Starting...",
          earlierSnapshot:
            "These results use an earlier patient snapshot. Start a new run to include newer records.",
          noGuidelineNotice:
            "No supported guideline was found for this patient snapshot.",
          statuses: {
            notApplicable: "Not applicable",
            guidelineUnavailable:
              "Unavailable — requires a supported guideline",
          },
          secondOpinionErrors: {
            incomplete:
              "The report ended before it was complete and was not published.",
            missingSections:
              "The report was missing required sections and was not published.",
            diagnosticReview:
              "The diagnostic review could not be safely validated.",
            treatmentReview:
              "The treatment review could not be safely validated.",
            actionSections:
              "The action sections could not be safely validated.",
            invalid: "The report could not be safely validated.",
            retry: "Retry",
          },
          verificationReminder: {
            title: "Check extracted information",
            description:
              "AI-extracted details can be incomplete or incorrect. Compare them with the original record before using these analyses.",
          },
          conditionTieDescription:
            "The records contain multiple possible primary diagnoses. Select the diagnosis confirmed by the care team before running analyses.",
          toasts: {
            started: "The analyses are now in progress.",
            partialFailureTemplate: "Partial: {tools}",
            allFailedTemplate: "Failed: {tools}",
            noRecommendations: "No recommendations",
            paymentRequired: "Payment required",
            failed: "Unable to run",
          },
        },
        tools: {
          guidelines: { description: "Guidelines" },
          secondOpinion: { description: "Second opinion" },
          deepSearch: { description: "Deep search" },
          trials: { description: "Trials" },
          molecularTumorBoard: { description: "Molecular tumor board" },
          messages: { description: "Messages" },
          marketplace: { description: "Marketplace" },
        },
      },
      sidebar: {
        items: {
          guidelines: "Guidelines",
          deepSearch: "Deep Search",
          trials: "Trials",
          molecularTumorBoard: "Molecular Tumor Board",
          marketplace: "Marketplace",
        },
      },
      caregiver: {
        proxy: {
          primaryDiagnosisLabel: "Primary diagnosis",
        },
      },
      getSecondOpinion: "Second Opinion",
      messages: {
        breadcrumb: "Messages",
      },
      guidelines: {
        progress: {
          stages: {
            queued: { title: "Queued" },
            analyzing: { title: "Analyzing" },
            preparing: { title: "Preparing" },
            completed: { title: "Completed" },
            failed: { title: "Failed" },
          },
        },
      },
      deepSearch: {
        reportCard: {
          status: {
            pending: "Pending",
            queued: "Queued",
            processing: "Processing",
            completed: "Completed",
            failed: "Failed",
          },
        },
        previousSearches: {
          title: "Previous searches",
        },
      },
      trials: {
        matching: {
          statusLabels: {
            idle: "Pending",
            queued: "Queued",
            processing: "Processing",
            completed: "Completed",
            failed: "Failed",
          },
        },
      },
      molecularTumorBoard: {
        status: {
          pending: "Pending",
          queued: "Queued",
          processing: "Processing",
          completed: "Completed",
          failed: "Failed",
        },
      },
    },
  }),
}));

vi.mock("~/hooks/use-relative-time", () => ({
  useRelativeTimeFormatter: () => () => "just now",
}));

vi.mock("~/lib/hooks/use-targeted-polling", () => ({
  useTargetedPolling: vi.fn(() => ({
    data: undefined,
    load: mockPollingLoad,
    state: "idle",
  })),
}));

vi.mock("~/lib/hooks/use-polling-signature-revalidation", () => ({
  usePollingSignatureRevalidation: vi.fn(() => mockHandlePollingSignature),
}));

vi.mock("~/lib/ux-analytics/client", () => ({
  trackUxEvent: vi.fn(),
}));

vi.mock("~/components/explore/his-export-card", () => ({
  HisExportCard: () => null,
}));

vi.mock("~/components/explore/patient-education-card", () => ({
  PatientEducationCard: () => null,
}));

vi.mock("~/components/patient/page-feedback", () => ({
  PageFeedback: () => null,
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/database/db.server", () => ({
  db: {},
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: vi.fn(),
}));

vi.mock("~/lib/services/molecular-tumor-board.server", () => ({
  listMolecularTumorBoardTasks: vi.fn(),
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientGuidelineStatus: vi.fn(),
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: vi.fn(),
}));

vi.mock("~/lib/services/explore-status", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/services/explore-status")
  >("~/lib/services/explore-status");
  return actual;
});

vi.mock("~/lib/services/pro-reports.server", () => ({
  getHisExportResult: vi.fn(),
  getHisExportStatus: vi.fn(),
  getLatestCompletedGuideline: vi.fn(),
  getPatientEducationResult: vi.fn(),
  getPatientEducationStatus: vi.fn(),
}));

vi.mock("~/lib/services/run-all-orchestrator.server", () => ({
  getLatestRunAllPollingSnapshot: vi.fn(),
}));

function idleExploreData() {
  return {
    guidelineStatus: {
      state: "not_started",
      guidelineId: null,
      updatedAt: null,
    },
    deepSearch: {
      latestReport: null,
      reportCount: 0,
    },
    trials: {
      job: null,
      updatedAt: null,
    },
    molecularTumorBoard: {
      latestTask: null,
    },
    secondOpinion: {
      state: "not_started",
      updatedAt: null,
    },
    language: "en",
    isProfessional: false,
    latestGuideline: null,
    hisExportJob: null,
    hisExportResult: null,
    patientEducationJob: null,
    patientEducationResult: null,
  };
}

describe("Explore run-all status", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({ proxyPatientId: "proxy-1" });
    mockUseActionData.mockReturnValue(undefined);
    mockUseNavigation.mockReturnValue({ state: "idle", formData: null });
  });

  it("does not label tools with no jobs as pending work", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: null,
    });
    render(<ExploreRoute />);
    expect(screen.queryAllByText("Pending")).toHaveLength(0);
    expect(
      screen.getByRole("button", { name: "Run all" }).hasAttribute("disabled"),
    ).toBe(false);
  });

  it("keeps completed guidance visible while a genomics-only refresh runs", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      guidelineStatus: {
        state: "completed",
        guidelineId: "Breast Cancer",
        updatedAt: "2026-10-11T20:00:00Z",
      },
      latestRunAll: {
        run: {
          id: "genomics-refresh",
          status: "processing",
          orchestrationVersion: 3,
        },
        children: [
          {
            tool: "molecularTumorBoard",
            status: "running",
            updatedAt: "2026-10-11T20:01:00Z",
          },
        ],
      },
    });
    render(<ExploreRoute />);
    expect(screen.getByText("Completed")).toBeTruthy();
    expect(screen.getByText("In progress: Molecular Tumor Board")).toBeTruthy();
    expect(screen.getByText("Analyzing")).toBeTruthy();
    expect(screen.queryAllByText("Pending")).toHaveLength(0);
  });

  it("shows completed results and their PDF status while the refresh waits", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: {
        run: { id: "refresh", status: "processing", orchestrationVersion: 3 },
        children: [
          {
            tool: "guidelineAnalysis",
            status: "retrying",
            sanitizedErrorCode: "pdf_pending",
            pdfState: "generating",
          },
          {
            tool: "trials",
            status: "retrying",
            sanitizedErrorCode: "pdf_pending",
            pdfState: "failed",
          },
          {
            tool: "secondOpinion",
            status: "retrying",
            sanitizedErrorCode: "provider_failure",
          },
        ],
      },
      secondOpinion: { state: "completed", updatedAt: null },
    });
    render(<ExploreRoute />);
    expect(screen.queryAllByText("Completed")).toHaveLength(2);
    expect(
      screen.getByText(en.common.reportPdfActions.generatingPdf),
    ).toBeTruthy();
    expect(
      screen.getByText(en.common.reportPdfActions.pdfUnavailable),
    ).toBeTruthy();
    expect(screen.getAllByText("Analyzing")).toHaveLength(1);
    expect(screen.getByText("In progress: Second Opinion")).toBeTruthy();
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Processing" })
        .disabled,
    ).toBe(true);
    const { useTargetedPolling } = await import(
      "~/lib/hooks/use-targeted-polling"
    );
    vi.mocked(useTargetedPolling).mock.lastCall?.[0].onData?.({
      signature: "finished",
      hasPendingJobs: false,
    });
    expect(mockHandlePollingSignature).toHaveBeenCalledWith("finished", {
      revalidateOnFirstSignature: true,
    });
  });

  it("explains that an existing run is already in progress", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    const formData = new FormData();
    formData.set("intent", "run-all");
    mockUseActionData.mockReturnValue({
      success: false,
      intent: "run-all",
      error: "active_run_exists",
    });
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: null,
    });
    mockUseNavigation.mockReturnValue({ state: "submitting", formData });

    const rendered = render(<ExploreRoute />);
    expect(screen.getByRole("button", { name: "Starting..." })).toBeTruthy();
    mockUseNavigation.mockReturnValue({ state: "idle", formData: null });
    rendered.rerender(<ExploreRoute />);

    expect(mockToastWarning).toHaveBeenCalledWith(
      "The analyses are now in progress.",
    );
  });

  it("shows the durable no-recommendations reason after an async failure", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: {
        run: {
          id: "run-all-empty-recommendation",
          status: "failed",
          lastError: "no_recommendations",
          createdAt: "2026-08-27T07:58:50.000Z",
          updatedAt: "2026-08-27T08:00:55.000Z",
          completedAt: "2026-08-27T08:00:55.000Z",
        },
        children: [],
      },
    });

    render(<ExploreRoute />);

    expect(
      screen.getByText(
        "No supported guideline was found for this patient snapshot.",
      ),
    ).toBeTruthy();
  });

  it("shows an informational no-guideline outcome after reload", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      trials: {
        job: { status: "completed", matchCount: 2 },
        updatedAt: "2026-08-27T08:00:55.000Z",
      },
      latestRunAll: {
        run: {
          id: "run-all-v2-empty-recommendation",
          status: "completed",
          orchestrationVersion: 2,
          lastError: null,
          createdAt: "2026-08-27T07:58:50.000Z",
          updatedAt: "2026-08-27T08:00:55.000Z",
          completedAt: "2026-08-27T08:00:55.000Z",
        },
        children: [
          {
            tool: "guidelineRecommendation",
            status: "skipped",
            sanitizedErrorCode: "guideline_recommendation_not_applicable",
          },
          {
            tool: "guidelineAnalysis",
            status: "skipped",
            sanitizedErrorCode: "prerequisite_not_applicable",
          },
          {
            tool: "secondOpinion",
            status: "skipped",
            sanitizedErrorCode: "prerequisite_not_applicable",
          },
          { tool: "trials", status: "completed" },
        ],
      },
    });

    render(<ExploreRoute />);

    expect(
      screen.getByText(
        "No supported guideline was found for this patient snapshot.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Not applicable")).toBeTruthy();
    expect(
      screen.getByText("Unavailable — requires a supported guideline"),
    ).toBeTruthy();
    expect(screen.getByText("Completed")).toBeTruthy();
  });

  it("shows a safe structured-output category and retry action", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: {
        run: {
          id: "run-all-v2-invalid-opinion",
          status: "partial_failed",
          orchestrationVersion: 2,
          lastError: "second_opinion_output_invalid_incomplete_response",
          createdAt: "2026-08-27T07:58:50.000Z",
          updatedAt: "2026-08-27T08:00:55.000Z",
          completedAt: "2026-08-27T08:00:55.000Z",
        },
        children: [
          { tool: "guidelineAnalysis", status: "completed" },
          {
            tool: "secondOpinion",
            status: "failed",
            sanitizedErrorCode:
              "second_opinion_output_invalid_incomplete_response",
          },
          { tool: "trials", status: "completed" },
        ],
      },
    });

    render(<ExploreRoute />);

    expect(
      screen.getByText(
        "The report ended before it was complete and was not published.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Retry" })).toBeTruthy();
  });

  it("shows active run-all state while child jobs are still blocked", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: {
        run: {
          id: "run-all-1",
          status: "processing",
          recommendedGuidelineId: null,
          createdAt: "2026-06-12T11:30:53.000Z",
          updatedAt: "2026-06-12T11:30:53.000Z",
          completedAt: null,
        },
        children: [
          {
            id: "child-guideline-analysis",
            tool: "guidelineAnalysis",
            status: "blocked",
            createdAt: "2026-06-12T11:30:53.000Z",
            updatedAt: "2026-06-12T11:30:53.000Z",
            completedAt: null,
          },
          {
            id: "child-second-opinion",
            tool: "secondOpinion",
            status: "blocked",
            createdAt: "2026-06-12T11:30:53.000Z",
            updatedAt: "2026-06-12T11:30:53.000Z",
            completedAt: null,
          },
          {
            id: "child-trials",
            tool: "trials",
            status: "blocked",
            createdAt: "2026-06-12T11:30:53.000Z",
            updatedAt: "2026-06-12T11:30:53.000Z",
            completedAt: null,
          },
        ],
      },
    });

    render(<ExploreRoute />);

    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Processing" })
        .disabled,
    ).toBe(true);
    expect(screen.getAllByText("Queued").length).toBeGreaterThanOrEqual(3);
  });

  it("reminds users to verify extracted information before Run All", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: null,
    });

    render(<ExploreRoute />);

    expect(screen.getByText("Check extracted information")).toBeTruthy();
    expect(
      screen.getByText(/Compare them with the original record/),
    ).toBeTruthy();
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Run all" })
        .disabled,
    ).toBe(false);
  });

  it("asks the caregiver to choose among tied primary diagnoses", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseActionData.mockReturnValue({
      success: false,
      intent: "run-all",
      error: "primary_condition_ambiguous",
      patientSnapshotId: "snapshot-1",
      conditionCandidates: [
        { label: "Lung cancer" },
        { label: "Breast cancer" },
      ],
    });
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: null,
    });

    render(<ExploreRoute />);

    expect(
      screen.getByRole("group", { name: "Primary diagnosis" }),
    ).toBeTruthy();
    expect(
      screen.getByText(/multiple possible primary diagnoses/i),
    ).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Lung cancer" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Breast cancer" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Run all" })).toBeTruthy();
  });

  it("shows completed statuses when the submitted run-all reuses cached results", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseActionData.mockReturnValue({
      success: true,
      intent: "run-all",
      runAllRunId: "run-all-fast",
      guidelineId: null,
      recommendationJobId: null,
      failedTools: [],
      startedTools: ["guidelineRecommendation"],
    });
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: {
        run: {
          id: "run-all-fast",
          status: "completed",
          recommendedGuidelineId: "Central Nervous System Cancers",
          createdAt: "2026-06-12T11:56:44.000Z",
          updatedAt: "2026-06-12T11:56:51.000Z",
          completedAt: "2026-06-12T11:56:51.000Z",
        },
        children: [
          {
            id: "child-guideline-analysis",
            tool: "guidelineAnalysis",
            status: "skipped",
            lastError: "cached_result_reused",
            createdAt: "2026-06-12T11:56:44.000Z",
            updatedAt: "2026-06-12T11:56:47.000Z",
            completedAt: "2026-06-12T11:56:47.000Z",
          },
          {
            id: "child-second-opinion",
            tool: "secondOpinion",
            status: "skipped",
            lastError: "cached_result_reused",
            createdAt: "2026-06-12T11:56:44.000Z",
            updatedAt: "2026-06-12T11:56:48.000Z",
            completedAt: "2026-06-12T11:56:48.000Z",
          },
          {
            id: "child-trials",
            tool: "trials",
            status: "skipped",
            lastError: "trial_matching_reused",
            createdAt: "2026-06-12T11:56:44.000Z",
            updatedAt: "2026-06-12T11:56:50.000Z",
            completedAt: "2026-06-12T11:56:50.000Z",
          },
          {
            id: "child-molecular-tumor-board",
            tool: "molecularTumorBoard",
            status: "skipped",
            lastError: "molecular_tumor_board_cached",
            createdAt: "2026-06-12T11:56:44.000Z",
            updatedAt: "2026-06-12T11:56:50.000Z",
            completedAt: "2026-06-12T11:56:50.000Z",
          },
        ],
      },
    });

    render(<ExploreRoute />);

    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Run all" })
        .disabled,
    ).toBe(false);
    expect(screen.getAllByText("Completed").length).toBeGreaterThanOrEqual(4);
  });

  it("marks a v2 run when newer patient records exist", async () => {
    const { default: ExploreRoute } = await import(
      "~/routes/dashboard/explore"
    );
    mockUseLoaderData.mockReturnValue({
      ...idleExploreData(),
      latestRunAll: {
        basedOnEarlierSnapshot: true,
        run: {
          id: "run-all-stale",
          status: "completed",
          orchestrationVersion: 2,
          conditionLabel: "Non-small cell lung cancer",
          createdAt: "2026-06-12T11:56:44.000Z",
          updatedAt: "2026-06-12T11:56:51.000Z",
          completedAt: "2026-06-12T11:56:51.000Z",
        },
        children: [],
      },
    });

    render(<ExploreRoute />);

    expect(
      screen.getByText(/results use an earlier patient snapshot/i),
    ).toBeTruthy();
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Run all" })
        .disabled,
    ).toBe(false);
  });
});
