import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { describe, expect, it, vi } from "vitest";

import {
  AnalysisReportWorkspace,
  buildAnalysisReportPlainText,
} from "~/components/reports/analysis-report-workspace";
import type { AnalysisReportManifestV2 } from "~/lib/analysis-report/manifest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const manifest: AnalysisReportManifestV2 = {
  schemaVersion: 2,
  promptVersion: 2,
  engine: "guideline",
  audience: "patient",
  language: "en",
  generatedAt: "2026-08-12T12:00:00.000Z",
  inputSnapshot: {
    sourceRef: "patient:snapshot",
    contentHash:
      "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  },
  assessmentStatus: "partial",
  bottomLine: "Discuss the documented finding with the treating clinician.",
  keyFindings: [
    {
      id: "finding-1",
      statement: "A diagnosis is documented in the governed snapshot.",
      priority: "high",
      certainty: "high",
      evidenceRefs: ["patient:record-1"],
    },
  ],
  dataGaps: [
    {
      id: "gap-1",
      title: "Final stage is missing",
      details: "The supplied snapshot does not contain the final stage.",
      priority: "high",
      evidenceRefs: [],
    },
  ],
  discussionItems: [
    {
      id: "question-1",
      question: "Which staging information should be confirmed?",
      priority: "high",
      evidenceRefs: ["guideline:section-1"],
    },
  ],
  limitations: ["Only the supplied governed snapshot was assessed."],
  sources: [
    {
      id: "patient:record-1",
      type: "patient",
      title: "Governed patient snapshot",
      freshness: "current",
    },
    {
      id: "guideline:section-1",
      type: "guideline",
      title: "Authorized guideline excerpt",
      freshness: "current",
      url: "https://example.org/guideline",
    },
  ],
};

function LocationProbe() {
  const location = useLocation();
  return <output aria-label="location">{location.search}</output>;
}

function renderWorkspace({
  entry = "/report",
  compatibility = "current" as const,
  reportManifest = manifest as AnalysisReportManifestV2 | null,
  defaultView = "simple" as const,
  onUpgrade,
}: {
  entry?: string;
  compatibility?: "current" | "legacy" | "unsupported";
  reportManifest?: AnalysisReportManifestV2 | null;
  defaultView?: "simple" | "clinical";
  onUpgrade?: () => void;
} = {}) {
  return render(
    <I18nProvider dictionary={en} language="en">
      <MemoryRouter initialEntries={[entry]}>
        <AnalysisReportWorkspace
          title="Guideline analysis"
          generationStatus="Completed"
          compatibility={compatibility}
          manifest={reportManifest}
          defaultView={defaultView}
          onUpgrade={onUpgrade}
        />
        <LocationProbe />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe("AnalysisReportWorkspace", () => {
  it("defaults direct patient reports to simple view and persists a view switch in the URL", async () => {
    const user = userEvent.setup();
    renderWorkspace();

    expect(
      screen
        .getByRole("button", { name: /in plain words/i })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    await user.click(screen.getByRole("button", { name: /clinical details/i }));

    expect(screen.getByLabelText("location").textContent).toContain(
      "view=clinical",
    );
    expect(screen.getByLabelText("location").textContent).toContain(
      "section=overview",
    );
  });

  it("honors stable clinical evidence deep links for managed contexts", () => {
    renderWorkspace({
      entry: "/report?view=clinical&section=evidence",
      defaultView: "clinical",
    });

    expect(
      screen.getByRole("heading", { name: "Evidence and sources" }),
    ).toBeTruthy();
    expect(screen.getByText("Governed patient snapshot")).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Open source details" })
        .getAttribute("href"),
    ).toBe("https://example.org/guideline");
  });

  it("links inline evidence to the mounted source panel with URL-backed state", () => {
    renderWorkspace({ entry: "/report?view=simple&section=overview" });

    const reference = screen.getByRole("link", {
      name: "Open source details: patient:record-1",
    });
    expect(reference.getAttribute("href")).toBe(
      "?view=simple&section=evidence#source-patient-record-1",
    );
    expect(screen.getByText("Governed patient snapshot")).toBeTruthy();
  });

  it("never renders legacy output and offers the auditable upgrade action", async () => {
    const user = userEvent.setup();
    const onUpgrade = vi.fn();
    renderWorkspace({
      compatibility: "legacy",
      reportManifest: null,
      onUpgrade,
    });

    expect(screen.queryByText(manifest.bottomLine)).toBeNull();
    expect(screen.getByText(/older analysis format/i)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /run free upgrade/i }));
    expect(onUpgrade).toHaveBeenCalledOnce();
  });

  it("uses the normalized fact set and warning for copy and export text", () => {
    const text = buildAnalysisReportPlainText(manifest);

    expect(text).toContain("UNVERIFIED AI DRAFT — CLINICIAN REVIEW REQUIRED.");
    expect(text).toContain(manifest.bottomLine);
    expect(text).toContain("Governed patient snapshot");
    expect(text).toContain("Only the supplied governed snapshot was assessed.");
  });
});
