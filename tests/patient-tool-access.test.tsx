import { render, screen } from "@testing-library/react";
import type React from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "~/lib/i18n/locales/en";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockGetMergedDictionary = vi.fn();
const mockScheduleSecondOpinionJob = vi.fn();
const mockTriggerDeepSearch = vi.fn();
const mockGetTumorBoardSources = vi.fn();
const mockStartMolecularTumorBoardTask = vi.fn();
const mockGetPatientGuidelineStatus = vi.fn();
const mockGetLatestTrialMatchingJob = vi.fn();
const mockRequirePatientWorkspaceCapability = vi.fn();

vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv: vi.fn(() => ({})),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: mockRequirePatientWorkspaceCapability,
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
  recordAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/services/second-opinion-worker.server", () => ({
  scheduleSecondOpinionJob: mockScheduleSecondOpinionJob,
}));

vi.mock("~/lib/services/deep-search-worker.server", () => ({
  listDeepSearchReports: vi.fn(() => Promise.resolve([])),
  getDeepSearchReport: vi.fn(),
  triggerDeepSearch: mockTriggerDeepSearch,
  DeepSearchTriggerError: class DeepSearchTriggerError extends Error {
    code = "start_failed";
    statusCode = 500;
  },
}));

vi.mock("~/lib/services/molecular-tumor-board.server", () => ({
  getTumorBoardSources: mockGetTumorBoardSources,
  listMolecularTumorBoardTasks: vi.fn(() => Promise.resolve([])),
  refreshMolecularTumorBoardTask: vi.fn(),
  startMolecularTumorBoardTask: mockStartMolecularTumorBoardTask,
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientGuidelineStatus: mockGetPatientGuidelineStatus,
}));

vi.mock("~/lib/services/trial-matching.worker.server", () => ({
  getLatestTrialMatchingJob: mockGetLatestTrialMatchingJob,
}));

vi.mock("~/lib/queries/second-opinion.server", () => ({
  fetchSecondOpinionReports: vi.fn(() => Promise.resolve([])),
  fetchSecondOpinionJobs: vi.fn(() => Promise.resolve([])),
  fetchSelectedGuidelineId: vi.fn(() => Promise.resolve(null)),
}));

vi.mock("~/lib/services/patient-context.server", () => ({
  getSnapshotDataHash: vi.fn(() => null),
}));

const mockDbChain = {
  from: vi.fn(() => ({
    where: vi.fn(() => ({
      limit: vi.fn(() => Promise.resolve([])),
      orderBy: vi.fn(() => ({
        limit: vi.fn(() => Promise.resolve([])),
      })),
    })),
  })),
};

vi.mock("~/lib/database/db.server", () => ({
  db: {
    select: vi.fn(() => mockDbChain),
    query: {
      guidelineJobs: {
        findFirst: vi.fn(() => Promise.resolve(null)),
      },
      secondOpinionReports: {
        findFirst: vi.fn(() => Promise.resolve(null)),
      },
    },
  },
}));

vi.mock("~/components/app-logo", () => ({
  AppLogo: () => <span>Polaris</span>,
}));

vi.mock("~/components/ui/sidebar", () => ({
  Sidebar: ({ children }: { children: React.ReactNode }) => (
    <aside>{children}</aside>
  ),
  SidebarContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SidebarHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SidebarMenu: ({ children }: { children: React.ReactNode }) => (
    <nav>{children}</nav>
  ),
  SidebarMenuButton: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SidebarMenuItem: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  useSidebar: () => ({ isMobile: false }),
}));

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en", direction: "ltr" }),
  useTranslations: () => ({
    attention: en.attention,
    dashboard: {
      uploadDocument: "Upload document",
      inviteSupportTeam: "Invite care circle",
      sidebar: {
        items: {
          overview: "Home",
          documents: "My records",
          selfReports: "Symptom notes",
          timeline: "Timeline",
          biomarkers: "Lab results",
          todos: "Tasks",
          messages: "Messages",
          supportTeam: "Care circle",
          guidelines: "Care guidance",
          trials: "Clinical trials",
          marketplace: "Research contribution",
          explore: "Explore",
          assistant: "Assistant",
        },
      },
    },
    supportWorkspace: {
      layout: { categories: { clinical: "Reports" } },
    },
  }),
}));

describe("patient caregiver-only Explore tools", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockRequireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient", name: "Patient One" },
    });
    mockResolveRequestLanguage.mockResolvedValue({ language: "en" });
    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      source: "stored_preference",
    });
    mockGetMergedDictionary.mockReturnValue({
      common: { messages: { invalidRequest: "Invalid request" } },
      dashboard: { secondOpinionPage: { metaTitle: "Second Opinion" } },
      errors: {
        serverConfiguration: "Server configuration error",
        unexpected: "Unexpected",
      },
    });
    mockScheduleSecondOpinionJob.mockResolvedValue({ jobId: "second-job-1" });
    mockTriggerDeepSearch.mockResolvedValue({ reportId: "deep-report-1" });
    mockGetTumorBoardSources.mockResolvedValue({
      pathologyReport: { documentId: "pathology-1" },
      genomicsReport: { documentId: "genomics-1" },
    });
    mockStartMolecularTumorBoardTask.mockResolvedValue({
      taskId: "mtb-task-1",
      status: "queued",
    });
    mockGetPatientGuidelineStatus.mockResolvedValue({
      state: "not_started",
      guidelineId: null,
      updatedAt: null,
    });
    mockGetLatestTrialMatchingJob.mockResolvedValue(null);
    mockRequirePatientWorkspaceCapability.mockResolvedValue({});
  });

  it("groups patient reports behind one index and omits Explore", async () => {
    const { PatientSidebar } = await import(
      "~/components/patient/layout/sidebar"
    );

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <PatientSidebar hideExplore showExploreToolLinks />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: /reports/i }).getAttribute("href"),
    ).toBe("/dashboard/reports");
    expect(
      screen
        .getByRole("link", { name: /research contribution/i })
        .getAttribute("href"),
    ).toBe("/dashboard/research-contribution");
    expect(screen.queryByRole("link", { name: /care guidance/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /clinical trials/i })).toBeNull();
    expect(
      screen.getByRole("link", { name: "Tasks" }).getAttribute("href"),
    ).toBe("/dashboard/tasks");
    expect(screen.queryByRole("link", { name: /explore/i })).toBeNull();
  });

  it("places Assistant directly after Home in the patient sidebar", async () => {
    const { PatientSidebar } = await import(
      "~/components/patient/layout/sidebar"
    );

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <PatientSidebar />
      </MemoryRouter>,
    );

    const labels = screen
      .getAllByRole("link")
      .map((link) => link.textContent?.trim());
    const homeIndex = labels.indexOf("Home");

    expect(homeIndex).toBeGreaterThanOrEqual(0);
    expect(labels[homeIndex + 1]).toBe("Assistant");
    expect(labels.indexOf("Assistant")).toBeLessThan(
      labels.indexOf("My records"),
    );
  });

  it("redirects the patient Explore route to care guidance", async () => {
    const { loader } = await import("~/routes/dashboard/explore");

    await expect(
      loader({
        request: new Request("https://polaris.test/dashboard/explore"),
      } as never),
    ).rejects.toMatchObject({ status: 302 });
  });

  it.each([
    [
      "Second Opinion",
      async () => (await import("~/routes/dashboard/second-opinion")).loader,
      "/dashboard/second-opinion",
    ],
    [
      "Deep Research",
      async () => (await import("~/routes/dashboard/deep-search")).loader,
      "/dashboard/deep-search",
    ],
    [
      "Molecular Tumor Board",
      async () =>
        (await import("~/routes/dashboard/molecular-tumor-board")).loader,
      "/dashboard/molecular-tumor-board",
    ],
  ])(
    "allows patient report-read loader access to %s",
    async (_label, loadLoader, path) => {
      const loader = await loadLoader();
      const request = new Request(`https://polaris.test${path}`);

      await loader({
        request,
        context: { cloudflare: { env: {} as Env } },
      } as never);

      expect(mockRequirePatientWorkspaceCapability).toHaveBeenCalledWith(
        request,
        "patient-1",
        "clinical-report.read",
      );
    },
  );

  it("blocks patient direct actions before scheduling caregiver-only tools", async () => {
    const [
      { action: secondOpinionAction },
      { action: deepSearchAction },
      { action: molecularTumorBoardAction },
    ] = await Promise.all([
      import("~/routes/dashboard/second-opinion"),
      import("~/routes/dashboard/deep-search"),
      import("~/routes/dashboard/molecular-tumor-board"),
    ]);

    await expect(
      secondOpinionAction({
        request: postForm("/dashboard/second-opinion", {
          intent: "second-opinion",
          guidelineId: "guideline-1",
        }),
        context: { cloudflare: { env: {} } },
      } as never),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      deepSearchAction({
        request: postForm("/dashboard/deep-search", {
          intent: "start-deep-search",
          userQuery: "Find targeted therapy options for EGFR positive cancer.",
        }),
        context: { cloudflare: { env: {} } },
      } as never),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      molecularTumorBoardAction({
        request: postForm("/dashboard/molecular-tumor-board", {
          intent: "start",
        }),
        context: { cloudflare: { env: {} } },
      } as never),
    ).rejects.toMatchObject({ status: 403 });

    expect(mockScheduleSecondOpinionJob).not.toHaveBeenCalled();
    expect(mockTriggerDeepSearch).not.toHaveBeenCalled();
    expect(mockStartMolecularTumorBoardTask).not.toHaveBeenCalled();
  });
});

function postForm(path: string, fields: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.set(key, value);
  }

  return new Request(`https://polaris.test${path}`, {
    method: "POST",
    body: formData,
  });
}

vi.mock("~/lib/services/patient-snapshot-read.server", () => ({
  getLatestPatientSnapshot: vi.fn(async () => undefined),
}));
