import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { ReportViewModeToggle } from "~/components/patient/report-view-mode-toggle";
import { AnalysisReportWorkspace } from "~/components/reports/analysis-report-workspace";
import { SecondOpinionDisplayShell } from "~/components/reports/second-opinion-display-shell";
import type { AnalysisReportManifestV2 } from "~/lib/analysis-report/manifest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const manifest: AnalysisReportManifestV2 = {
  schemaVersion: 2,
  promptVersion: 2,
  engine: "second_opinion",
  audience: "caregiver",
  language: "en",
  generatedAt: "2026-08-15T12:00:00.000Z",
  inputSnapshot: {
    sourceRef: "patient:snapshot",
    contentHash:
      "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  },
  assessmentStatus: "assessed",
  bottomLine: "Review the report with the treating care team.",
  keyFindings: [],
  dataGaps: [],
  discussionItems: [],
  limitations: [],
  sources: [],
};

function ViewToggle() {
  return <ReportViewModeToggle value="clinical" onChange={vi.fn()} />;
}

function renderEmbeddedReport() {
  return render(
    <I18nProvider dictionary={en} language="en">
      <MemoryRouter
        initialEntries={["/report?view=clinical&section=clinical-report"]}
      >
        <AnalysisReportWorkspace
          title="Independent Second Opinion"
          compatibility="current"
          manifest={manifest}
          defaultView="clinical"
          productSections={[
            {
              id: "clinical-report",
              title: en.common.reportViewMode.modes.clinical.label,
              clinicalOnly: true,
              showTitle: false,
              content: (
                <SecondOpinionDisplayShell
                  embeddedInWorkspace
                  showReportHeader={false}
                  showViewModeToggle={false}
                  title="Independent Second Opinion"
                  generatedLabel="Generated 15 minutes ago"
                  actions={<button type="button">Copy report</button>}
                  viewModeToggle={<ViewToggle />}
                >
                  <p>Patient-specific clinical report</p>
                </SecondOpinionDisplayShell>
              ),
            },
          ]}
        />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe("second-opinion rendered workspace layout", () => {
  it("shows one report title and one workspace view toggle", () => {
    renderEmbeddedReport();

    expect(
      screen.getAllByRole("heading", {
        name: "Independent Second Opinion",
      }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: /in plain words/i }),
    ).toHaveLength(1);
    const clinicalHeading = screen.getByRole("heading", {
      name: "Clinical details",
    });
    expect(clinicalHeading.className).toContain("sr-only");
    expect(
      screen.getByRole("button", { name: "Clinical details" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("region", {
        name: "Clinical details",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Generated 15 minutes ago")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy report" })).toBeTruthy();
  });

  it("preserves the standalone report title and view toggle", () => {
    render(
      <I18nProvider dictionary={en} language="en">
        <SecondOpinionDisplayShell
          embeddedInWorkspace={false}
          showReportHeader
          showViewModeToggle
          title="Independent Second Opinion"
          generatedLabel="Generated 15 minutes ago"
          actions={<button type="button">Copy report</button>}
          viewModeToggle={<ViewToggle />}
        >
          <p>Patient-specific clinical report</p>
        </SecondOpinionDisplayShell>
      </I18nProvider>,
    );

    expect(
      screen.getByRole("heading", { name: "Independent Second Opinion" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /in plain words/i }),
    ).toBeTruthy();
  });
});
