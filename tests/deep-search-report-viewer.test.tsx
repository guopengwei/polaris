import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  DeepSearchReportViewer,
  linkDeepSearchInlineCitations,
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

  it("shows the report and references as one linear document", () => {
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
});
