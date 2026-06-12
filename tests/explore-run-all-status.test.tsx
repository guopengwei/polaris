import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockUseLoaderData = vi.fn();
const mockUseActionData = vi.fn();
const mockUseNavigation = vi.fn();
const mockUseParams = vi.fn();
const mockRevalidate = vi.fn();
const mockPollingLoad = vi.fn();
const mockHandlePollingSignature = vi.fn();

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
  useTranslations: () => ({
    common: {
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
          running: "Running...",
          toasts: {
            started: "Started all analyses.",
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
      screen.getByRole<HTMLButtonElement>("button", { name: "Running..." })
        .disabled,
    ).toBe(true);
    expect(screen.getAllByText("Queued").length).toBeGreaterThanOrEqual(3);
  });
});
