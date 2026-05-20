import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DeepSearchProgressCard } from "~/components/patient/deep-search/ProgressCard";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type {
  DeepSearchReportView,
  DeepSearchRoundDetails,
} from "~/lib/services/deep-search-worker.server";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const baseReport: DeepSearchReportView["report"] = {
  id: "deep-report-1",
  userQuery: "Find treatment evidence",
  status: "processing",
  pdfKey: null,
  phase: "researching",
  totalRounds: 3,
  currentRound: 3,
  citationCount: 0,
  model: "gemini-test",
  startedAt: "2026-01-01T00:00:00.000Z",
  completedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:01:00.000Z",
  biomarkerContext: null,
  patientSnapshotId: null,
  patientSnapshotDocumentCount: null,
  hasNewerPatientSnapshot: false,
  contextSummary: null,
  fullReport: null,
  metadata: { phase: "researching" },
};

function makeRound(roundNumber: number): DeepSearchRoundDetails {
  return {
    id: `round-${roundNumber}`,
    roundNumber,
    queryUsed: `query ${roundNumber}`,
    summary: `summary ${roundNumber}`,
    keyFindings: [],
    recommendations: [],
    sourceCount: 0,
    completedAt: "2026-01-01T00:00:00.000Z",
    rawResponse: null,
  };
}

function renderProgressCard({
  report = baseReport,
  rounds,
}: {
  report?: DeepSearchReportView["report"];
  rounds: DeepSearchRoundDetails[];
}) {
  render(
    <I18nProvider language="en" dictionary={en}>
      <DeepSearchProgressCard report={report} rounds={rounds} />
    </I18nProvider>,
  );
}

describe("DeepSearchProgressCard", () => {
  it("keeps the bar aligned with completed rounds while the next round is running", () => {
    renderProgressCard({ rounds: [makeRound(1), makeRound(2)] });

    expect(screen.getByText("2/3")).toBeTruthy();

    const progressIndicator = screen.getByRole("progressbar")
      .firstElementChild as HTMLElement | null;
    expect(progressIndicator?.style.transform).toContain("translateX(-33.33");
  });
});
