import { act, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CaregiverGuidelinesContent } from "~/components/guideline/CaregiverGuidelinesContent";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type {
  GuidelineAnalysisView,
  GuidelineJobView,
} from "~/lib/queries/guidelines.server";

const mockPolling = vi.hoisted(() => ({
  load: vi.fn(),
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
      submit: vi.fn(),
    }),
    useRevalidator: () => ({
      revalidate: mockPolling.revalidate,
      state: "idle",
    }),
  };
});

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
