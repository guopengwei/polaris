import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";

import {
  DeepSearchReportViewer,
  linkDeepSearchInlineCitations,
  splitDeepSearchReportSections,
} from "~/components/patient/deep-search/ReportViewer";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import { normalizeDeepSearchReportMarkdown } from "~/lib/markdown/deep-search-report";
import type { DeepSearchReportView } from "~/lib/services/deep-search-worker.server";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const failedReport: DeepSearchReportView["report"] = {
  id: "deep-report-failed",
  userQuery: "Find treatment evidence",
  status: "failed",
  pdfKey: null,
  phase: null,
  totalRounds: 3,
  currentRound: 0,
  citationCount: 0,
  startedAt: "2026-01-01T00:00:00.000Z",
  completedAt: "2026-01-01T00:01:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:01:00.000Z",
  biomarkerContext: null,
  patientSnapshotId: null,
  patientSnapshotDocumentCount: 1,
  hasNewerPatientSnapshot: false,
  contextSummary: "Patient context",
  fullReport: null,
  metadata: {
    failureCode: "grounding_unavailable",
    error: "Research sources could not be verified.",
  },
};

const completedReport: DeepSearchReportView["report"] = {
  ...failedReport,
  id: "deep-report-completed",
  status: "completed",
  citationCount: 1,
  fullReport: "## Findings\n\nThis is the complete research report. [1]",
  metadata: null,
};

describe("DeepSearchReportViewer", () => {
  it("separates a report into readable sections", () => {
    const sections = splitDeepSearchReportSections(
      "## Answer\nShort answer.\n\n## Evidence details\nDense evidence.",
    );

    expect(sections).toEqual([
      {
        title: "Answer",
        markdown: "## Answer\nShort answer.",
        bodyMarkdown: "Short answer.",
      },
      {
        title: "Evidence details",
        markdown: "## Evidence details\nDense evidence.",
        bodyMarkdown: "Dense evidence.",
      },
    ]);
  });

  it("normalizes common research Markdown artifacts", () => {
    expect(
      normalizeDeepSearchReportMarkdown(
        "- • **Eligibility:** TMB-High ($\\ge 10$ mut/Mb) * After progression",
      ),
    ).toBe("- **Eligibility:** TMB-High (≥ 10 mut/Mb) — After progression");
  });

  it("shows a truthful refunded state when grounding retries are exhausted", () => {
    render(
      <I18nProvider language="en" dictionary={en}>
        <DeepSearchReportViewer report={failedReport} citations={[]} />
      </I18nProvider>,
    );

    expect(
      screen.getByText(
        "Research sources could not be verified after several attempts. No credits were used. Start a new search to try again.",
      ),
    ).not.toBeNull();
    expect(
      screen.queryByText(
        "Final report will appear once all rounds are complete.",
      ),
    ).toBeNull();
  });

  it("shows a short report and its references", () => {
    expect(
      linkDeepSearchInlineCitations("Finding [1]", [
        {
          id: "citation-1",
          citationKey: "[1]",
          title: "Verified clinical source",
          url: "https://example.com/source",
          authors: [],
          publicationDate: null,
          accessedAt: null,
        },
      ]),
    ).toBe("Finding [1](https://example.com/source)");
    render(
      <I18nProvider language="en" dictionary={en}>
        <DeepSearchReportViewer
          report={completedReport}
          citations={[
            {
              id: "citation-1",
              citationKey: "[1]",
              title: "Verified clinical source",
              url: "https://example.com/source",
              authors: ["Research Group"],
              publicationDate: "2025",
              accessedAt: "2026-01-01T00:00:00.000Z",
            },
          ]}
        />
      </I18nProvider>,
    );

    expect(
      screen.getByText(/This is the complete research report\./),
    ).not.toBeNull();
    expect(screen.getByText("Verified clinical source")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Answer" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sources" })).toBeNull();
    expect(screen.queryByText("In plain words")).toBeNull();
    expect(screen.queryByText("Clinical details")).toBeNull();
    expect(screen.queryByText("Key sources")).toBeNull();
  });

  it("keeps the answer and questions visible while disclosing dense detail on demand", () => {
    const report = {
      ...completedReport,
      fullReport: [
        "## What the research found",
        "Short answer.",
        "## Options and trade-offs",
        "Option comparison.",
        "## Evidence details",
        "Dense evidence.",
        "## Relevant trials",
        "Trial detail.",
        "## Questions for your care team",
        "Question to ask.",
      ].join("\n"),
    };
    const { container } = render(
      <I18nProvider language="en" dictionary={en}>
        <DeepSearchReportViewer report={report} citations={[]} />
      </I18nProvider>,
    );

    expect(screen.getByText(/Short answer\./)).not.toBeNull();
    expect(screen.getByText(/Question to ask\./)).not.toBeNull();
    const disclosures = [...container.querySelectorAll("details")];
    expect(disclosures).toHaveLength(2);
    expect(disclosures.every((details) => !details.open)).toBe(true);
    expect(screen.getByText("Evidence details")).not.toBeNull();
    expect(screen.getByText("Relevant trials")).not.toBeNull();
  });

  it("hides legacy report text and offers a free upgrade", async () => {
    const legacyReport = {
      ...completedReport,
      compatibility: "legacy" as const,
      upgradeEligible: true,
      promptVersion: 4,
      schemaVersion: 2,
      fullReport: "## What the research found\nLegacy report must stay hidden.",
    };
    const router = createMemoryRouter([
      {
        path: "/",
        element: (
          <I18nProvider language="en" dictionary={en}>
            <DeepSearchReportViewer report={legacyReport} citations={[]} />
          </I18nProvider>
        ),
      },
    ]);

    render(<RouterProvider router={router} />);

    expect(await screen.findByText(/older analysis format/i)).not.toBeNull();
    expect(
      screen.getByRole("button", { name: /run free upgrade/i }),
    ).not.toBeNull();
    expect(screen.queryByText(/legacy report must stay hidden/i)).toBeNull();
  });
});
