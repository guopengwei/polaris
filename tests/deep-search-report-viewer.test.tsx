import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DeepSearchReportViewer } from "~/components/patient/deep-search/ReportViewer";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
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

describe("DeepSearchReportViewer", () => {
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
});
