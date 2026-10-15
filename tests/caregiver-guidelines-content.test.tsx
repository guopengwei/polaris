import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CaregiverGuidelinesContent } from "~/components/guideline/CaregiverGuidelinesContent";
import { buildAnalysisReportManifestV2 } from "~/lib/analysis-report/normalization";
import { normalizeGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type {
  GuidelineAnalysisView,
  GuidelineJobView,
} from "~/lib/queries/guidelines.server";

const mockPolling = vi.hoisted(() => ({
  load: vi.fn(),
  submit: vi.fn(),
  revalidate: vi.fn(),
  options: null as null | {
    onData?: (data: { signature?: string; hasPendingJobs?: boolean }) => void;
  },
}));

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useFetcher: () => ({
      Form: (props: ComponentProps<"form">) => <form {...props} />,
      data: null,
      load: mockPolling.load,
      state: "idle",
      submit: mockPolling.submit,
    }),
    useRevalidator: () => ({
      revalidate: mockPolling.revalidate,
      state: "idle",
    }),
  };
});

vi.mock("~/hooks/use-mobile", () => ({ useIsMobile: () => false }));

vi.mock("~/hooks/use-auth-user", () => ({
  useAuthUser: () => ({
    user: {
      email: "support@example.com",
    },
  }),
}));

vi.mock("~/lib/hooks/use-report-pdf-polling", () => ({
  useReportPdfPolling: () => ({
    isPolling: false,
    pdfState: "missing",
    pollUrl: null,
  }),
}));

vi.mock("~/lib/hooks/use-targeted-polling", () => ({
  useTargetedPolling: (options: typeof mockPolling.options) => {
    mockPolling.options = options;
    return {
      data: null,
      load: mockPolling.load,
      state: "idle",
    };
  },
}));

describe("CaregiverGuidelinesContent", () => {
  afterEach(() => {
    vi.useRealTimers();
    mockPolling.load.mockReset();
    mockPolling.submit.mockReset();
    mockPolling.revalidate.mockReset();
    mockPolling.options = null;
  });

  it("shows a forced re-run analysis action even for view-only access", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-31T17:00:00.000Z"));

    render(
      <I18nProvider dictionary={en} language="en">
        <CaregiverGuidelinesContent
          patientId="patient-1"
          patientAiLanguage="en"
          supportAiLanguage="en"
          selectedGuidelineId="Pancreatic Cancer"
          selectedGuidelineReference={null}
          currentAnalysis={
            {
              id: "analysis-1",
              audience: "caregiver",
              guidelineId: "Pancreatic Cancer",
              contextHash: "context-1",
              language: "en",
              pdfKey: null,
              comprehensiveReport: null,
              executiveSummary: null,
              overallAssessment: null,
              complianceScore: null,
              status: "completed",
              currentStage: "completed",
              generatedAt: "2026-04-30T12:00:00.000Z",
            } satisfies GuidelineAnalysisView
          }
          jobs={[]}
          canManage={false}
          guidelineSummaries={[
            {
              id: "Pancreatic Cancer",
              title: "Pancreatic Cancer",
              version: "1.2026",
              updatedAt: "2026-04-30",
              metaLabel: "NCCN",
            },
          ]}
        />
      </I18nProvider>,
    );

    const rerunButton = screen.getByRole("button", {
      name: /re-run analysis/i,
    }) as HTMLButtonElement;
    const rerunForm = rerunButton.closest("form");

    expect(rerunButton).toBeTruthy();
    expect(rerunButton.disabled).toBe(false);
    expect(rerunForm).toBeTruthy();

    const formData = new FormData(rerunForm as HTMLFormElement);
    expect(formData.get("intent")).toBe("run-analysis");
    expect(formData.get("guidelineId")).toBe("Pancreatic Cancer");
    expect(formData.get("force")).toBe("1");
    expect(screen.getByText("Generated 1 month ago")).toBeTruthy();
  });

  it("shows a terminal failure instead of presenting an empty artifact as generated", async () => {
    render(
      <I18nProvider dictionary={en} language="en">
        <CaregiverGuidelinesContent
          patientId="patient-1"
          patientAiLanguage="en"
          supportAiLanguage="en"
          selectedGuidelineId="Prostate Cancer"
          selectedGuidelineReference={null}
          currentAnalysis={
            {
              id: "failed-analysis-1",
              audience: "caregiver",
              guidelineId: "Prostate Cancer",
              contextHash: "context-1",
              language: "en",
              pdfKey: null,
              comprehensiveReport: null,
              executiveSummary: null,
              overallAssessment: null,
              complianceScore: null,
              status: "failed",
              currentStage: "analyzing_compliance",
              generatedAt: "2026-08-15T09:42:58.000Z",
            } satisfies GuidelineAnalysisView
          }
          jobs={[
            {
              id: "failed-job-1",
              type: "analysis",
              guidelineId: "Prostate Cancer",
              audience: "caregiver",
              contextHash: "context-1",
              questionHash: null,
              language: "en",
              status: "failed",
              currentStage: "analyzing_compliance",
              attempts: 3,
              maxAttempts: 3,
              lastError: "sanitized_failure",
              payload: null,
              result: null,
              queuedAt: "2026-08-15T09:42:50.000Z",
              startedAt: "2026-08-15T09:42:51.000Z",
              completedAt: "2026-08-15T09:45:00.000Z",
            } satisfies GuidelineJobView,
          ]}
          canManage
          guidelineSummaries={[
            {
              id: "Prostate Cancer",
              title: "Prostate Cancer",
              version: "1.2026",
              updatedAt: "2026-08-01",
              metaLabel: "NCCN",
            },
          ]}
        />
      </I18nProvider>,
    );

    expect(await screen.findByText("Needs attention")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /re-run analysis/i }),
    ).toBeTruthy();
    expect(screen.queryByText(/Generated /)).toBeNull();
    expect(
      screen.queryByText("No comprehensive report data available."),
    ).toBeNull();
  });

  it("does not let an older failed job hide a later completed report", () => {
    render(
      <I18nProvider dictionary={en} language="en">
        <CaregiverGuidelinesContent
          patientId="patient-1"
          patientAiLanguage="en"
          supportAiLanguage="en"
          selectedGuidelineId="Prostate Cancer"
          selectedGuidelineReference={null}
          currentAnalysis={
            {
              id: "completed-analysis-2",
              audience: "caregiver",
              guidelineId: "Prostate Cancer",
              contextHash: "context-2",
              language: "en",
              pdfKey: null,
              comprehensiveReport: null,
              executiveSummary: null,
              overallAssessment: null,
              complianceScore: null,
              status: "completed",
              currentStage: "completed",
              generatedAt: "2026-08-15T10:05:00.000Z",
            } satisfies GuidelineAnalysisView
          }
          jobs={
            [
              {
                id: "completed-job-2",
                type: "analysis",
                guidelineId: "Prostate Cancer",
                audience: "caregiver",
                contextHash: "context-2",
                questionHash: null,
                language: "en",
                status: "completed",
                currentStage: "completed",
                attempts: 1,
                maxAttempts: 3,
                lastError: null,
                payload: null,
                result: null,
                queuedAt: "2026-08-15T10:04:00.000Z",
                startedAt: "2026-08-15T10:04:01.000Z",
                completedAt: "2026-08-15T10:05:00.000Z",
              },
              {
                id: "failed-job-1",
                type: "analysis",
                guidelineId: "Prostate Cancer",
                audience: "caregiver",
                contextHash: "context-1",
                questionHash: null,
                language: "en",
                status: "failed",
                currentStage: "analyzing_compliance",
                attempts: 3,
                maxAttempts: 3,
                lastError: "sanitized_failure",
                payload: null,
                result: null,
                queuedAt: "2026-08-15T09:42:50.000Z",
                startedAt: "2026-08-15T09:42:51.000Z",
                completedAt: "2026-08-15T09:45:00.000Z",
              },
            ] satisfies GuidelineJobView[]
          }
          canManage
          guidelineSummaries={[
            {
              id: "Prostate Cancer",
              title: "Prostate Cancer",
              version: "1.2026",
              updatedAt: "2026-08-01",
              metaLabel: "NCCN",
            },
          ]}
        />
      </I18nProvider>,
    );

    expect(screen.getByText(/Generated /)).toBeTruthy();
    expect(screen.queryByText("Needs attention")).toBeNull();
  });

  it("revalidates on the first active polling signature", () => {
    render(
      <I18nProvider dictionary={en} language="en">
        <CaregiverGuidelinesContent
          patientId="patient-1"
          patientAiLanguage="en"
          supportAiLanguage="en"
          selectedGuidelineId="Pancreatic Cancer"
          selectedGuidelineReference={null}
          currentAnalysis={null}
          jobs={[
            {
              id: "job-1",
              type: "analysis",
              guidelineId: "Pancreatic Cancer",
              audience: "caregiver",
              contextHash: "context-1",
              questionHash: null,
              language: "en",
              status: "queued",
              currentStage: null,
              attempts: 0,
              maxAttempts: 5,
              lastError: null,
              payload: null,
              result: null,
              queuedAt: "2026-06-11T01:00:00.000Z",
              startedAt: null,
              completedAt: null,
            } satisfies GuidelineJobView,
          ]}
          canManage
          guidelineSummaries={[
            {
              id: "Pancreatic Cancer",
              title: "Pancreatic Cancer",
              version: "1.2026",
              updatedAt: "2026-04-30",
              metaLabel: "NCCN",
            },
          ]}
        />
      </I18nProvider>,
    );

    act(() => {
      mockPolling.options?.onData?.({
        signature: "job-1|processing|initializing|0|2026-06-11T01:00:02.000Z||",
        hasPendingJobs: true,
      });
    });

    expect(mockPolling.revalidate).toHaveBeenCalledTimes(1);
  });
});

it.each(["unavailable", "pending", "review_required"] as const)(
  "only requires manual selection for an uncertain result (%s)",
  (state) => {
    render(
      <I18nProvider dictionary={en} language="en">
        <CaregiverGuidelinesContent
          patientId="patient"
          patientAiLanguage="en"
          supportAiLanguage="en"
          selectedGuidelineId={null}
          guidelineSelectionState={state}
          selectedGuidelineReference={null}
          currentAnalysis={null}
          jobs={[]}
          canManage
          guidelineSummaries={[]}
        />
      </I18nProvider>,
    );
    const manual = screen.queryByRole("button", {
      name: en.supportWorkspace.guidelines.emptyState.selectGuidelineButton,
    });
    if (state === "review_required") expect(manual).not.toBeNull();
    else {
      expect(manual).toBeNull();
      if (state === "unavailable") {
        fireEvent.click(
          screen.getByRole("button", {
            name: en.dashboard.guidelines.selection.getSuggestions,
          }),
        );
        expect(mockPolling.submit).toHaveBeenCalledWith(
          { intent: "get-suggestions" },
          { method: "post" },
        );
      } else
        expect(
          (
            screen.getByRole("button", {
              name: en.dashboard.guidelines.selection.getSuggestionsLoading,
            }) as HTMLButtonElement
          ).disabled,
        ).toBe(true);
    }
  },
);

it("keeps the support shell as the only h1 after the deferred report resolves", async () => {
  const manifest = await buildAnalysisReportManifestV2({
    engine: "guideline",
    audience: "caregiver",
    language: "en",
    generatedAt: new Date(),
    inputSnapshotIdentity: "heading-fixture",
    assessmentStatus: "partial",
    bottomLine: "Review the supplied evidence.",
    keyFindings: [],
    limitations: ["Synthetic review."],
    sources: [
      {
        id: "patient:snapshot",
        type: "patient",
        title: "Synthetic snapshot",
        freshness: "current",
      },
    ],
  });
  render(
    <MemoryRouter>
      <h1>Patient workspace</h1>
      <I18nProvider dictionary={en} language="en">
        <CaregiverGuidelinesContent
          patientId="patient-1"
          patientAiLanguage="en"
          supportAiLanguage="en"
          selectedGuidelineId="test-guideline"
          selectedGuidelineReference={null}
          jobs={[]}
          canManage={false}
          guidelineSummaries={[]}
          analysisReportV2Enabled
          currentAnalysis={{
            id: "heading-report",
            guidelineId: "test-guideline",
            contextHash: "heading-fixture",
            language: "en",
            pdfKey: null,
            comprehensiveReport: normalizeGuidelineAnalysisPayload({
              diagnosis: {},
              treatmentStrategy: {
                decisionTree: [],
                visualTimeline: [],
                clinicalTrialKeywords: [],
              },
              toxicityManagement: {
                sideEffectMatrix: [],
                prehabilitationPlan: [],
              },
              holisticCare: {},
              questionsForDoctor: [],
              overallAssessment: "not_assessed",
              executiveSummary: "Review supplied evidence.",
            }),
            executiveSummary: null,
            overallAssessment: null,
            complianceScore: null,
            status: "completed",
            currentStage: "completed",
            promptVersion: 2,
            schemaVersion: 2,
            reportManifest: manifest,
            audience: "caregiver",
            generatedAt: new Date().toISOString(),
          }}
        />
      </I18nProvider>
    </MemoryRouter>,
  );
  const workspace = await screen.findByTestId("analysis-report-workspace");
  expect(workspace.querySelector("header h2")?.textContent).toBe(
    en.supportWorkspace.guidelines.caregiverReport.summaryTitle,
  );
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
});
