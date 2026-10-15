import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
  useLocation,
} from "react-router";
import { describe, expect, it, vi } from "vitest";

import {
  AnalysisReportWorkspace,
  buildAnalysisReportPlainText,
  VersionedAnalysisReportWorkspace,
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
    {
      id: "general:background",
      type: "external",
      title: "General cancer background",
      freshness: "current",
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
  withClinicalSection = false,
  conditionContext,
  embeddedInReportCard = false,
  exclusiveClinicalView = false,
  showHeaderTitle = true,
  sourcePresentation,
}: {
  entry?: string;
  compatibility?: "current" | "legacy" | "unsupported";
  reportManifest?: AnalysisReportManifestV2 | null;
  defaultView?: "simple" | "clinical";
  onUpgrade?: () => void;
  withClinicalSection?: boolean;
  conditionContext?: string;
  embeddedInReportCard?: boolean;
  exclusiveClinicalView?: boolean;
  showHeaderTitle?: boolean;
  sourcePresentation?: {
    guideline?: { title: string; detail?: string | null };
  };
} = {}) {
  return render(
    <I18nProvider dictionary={en} language="en">
      <MemoryRouter initialEntries={[entry]}>
        <AnalysisReportWorkspace
          title="Guideline analysis"
          conditionContext={conditionContext}
          compatibility={compatibility}
          manifest={reportManifest}
          defaultView={defaultView}
          onUpgrade={onUpgrade}
          embeddedInReportCard={embeddedInReportCard}
          exclusiveClinicalView={exclusiveClinicalView}
          showHeaderTitle={showHeaderTitle}
          sourcePresentation={sourcePresentation}
          productSections={
            withClinicalSection
              ? [
                  {
                    id: "clinical-report",
                    title: "Clinical report",
                    content: <p>Condition-specific clinical detail</p>,
                    clinicalOnly: true,
                  },
                ]
              : undefined
          }
        />
        <LocationProbe />
      </MemoryRouter>
    </I18nProvider>,
  );
}

describe("AnalysisReportWorkspace", () => {
  it("renders the pending viewer before a current manifest exists", () => {
    const router = createMemoryRouter(
      [
        {
          path: "/report",
          element: (
            <I18nProvider dictionary={en} language="en">
              <VersionedAnalysisReportWorkspace
                artifact={{
                  id: "pending-report",
                  engine: "guideline",
                  promptVersion: 2,
                  schemaVersion: 2,
                  reportManifest: null,
                }}
                enabled
                pending
                legacyViewer={<p role="status">Generating report</p>}
                title="Guideline analysis"
                defaultView="clinical"
              />
            </I18nProvider>
          ),
        },
      ],
      { initialEntries: ["/report"] },
    );

    render(<RouterProvider router={router} />);

    expect(screen.getByRole("status").textContent).toBe("Generating report");
    expect(screen.queryByText(/newer format/i)).toBeNull();
  });

  it("can defer a repeated page title while retaining report controls", () => {
    renderWorkspace({ showHeaderTitle: false });

    expect(
      screen.queryByRole("heading", { name: "Guideline analysis" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: /in plain words/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole("navigation", { name: "Report section" }),
    ).toBeTruthy();
  });

  it("defers shared header controls and restores card padding when embedded", () => {
    renderWorkspace({ embeddedInReportCard: true });

    expect(
      screen.queryByRole("heading", { name: "Guideline analysis" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /in plain words/i }),
    ).toBeNull();

    const content = screen.getByTestId("analysis-report-workspace-content");
    expect(content.className).toContain("px-4");
    expect(content.className).toContain("md:px-6");
    expect(content.className).toContain("max-w-6xl");
  });

  it("shows the full report directly in an exclusive clinical view", () => {
    renderWorkspace({
      entry: "/report?view=clinical&section=patient-bottom-line",
      defaultView: "clinical",
      withClinicalSection: true,
      embeddedInReportCard: true,
      exclusiveClinicalView: true,
    });

    expect(
      screen.queryByRole("navigation", { name: "Report section" }),
    ).toBeNull();
    expect(screen.getByText("Condition-specific clinical detail")).toBeTruthy();
    expect(
      screen.getByText("Condition-specific clinical detail").closest("section")
        ?.className,
    ).toContain("block");
    expect(
      screen.getByTestId("analysis-report-workspace-content").className,
    ).not.toContain("max-w-6xl");
  });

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

  it("keeps each role view within four condition-focused sections", () => {
    const { unmount } = renderWorkspace({ withClinicalSection: true });
    const simpleNavigation = screen.getByRole("navigation", {
      name: "Report section",
    });
    expect(within(simpleNavigation).getAllByRole("button")).toHaveLength(3);
    expect(within(simpleNavigation).queryByText("Clinical report")).toBeNull();
    expect(within(simpleNavigation).queryByText("Provenance")).toBeNull();
    unmount();

    renderWorkspace({
      defaultView: "clinical",
      withClinicalSection: true,
    });
    const clinicalNavigation = screen.getByRole("navigation", {
      name: "Report section",
    });
    expect(within(clinicalNavigation).getAllByRole("button")).toHaveLength(4);
    expect(
      within(clinicalNavigation).getByText("Clinical report"),
    ).toBeTruthy();
  });

  it("honors stable clinical evidence deep links for managed contexts", () => {
    renderWorkspace({
      entry: "/report?view=clinical&section=evidence",
      defaultView: "clinical",
    });

    expect(
      screen.getByRole("heading", { name: "Evidence and sources" }),
    ).toBeTruthy();
    expect(screen.queryByText("Governed patient snapshot")).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Open source details" })
        .getAttribute("href"),
    ).toBe("https://example.org/guideline");
  });

  it("omits redundant internal source links from inline evidence", () => {
    renderWorkspace({ entry: "/report?view=simple&section=overview" });

    expect(screen.queryByText("Governed patient snapshot")).toBeNull();
    expect(screen.queryByText("patient:record-1")).toBeNull();
    expect(screen.queryByText("General cancer background")).toBeNull();
  });

  it("presents the selected guideline instead of generic source metadata", () => {
    renderWorkspace({
      entry: "/report?view=simple&section=evidence",
      reportManifest: {
        ...manifest,
        sources: manifest.sources.map((source) =>
          source.type === "guideline"
            ? {
                ...source,
                title: "Authorized guideline package",
                freshness: "unknown" as const,
              }
            : source,
        ),
      },
      sourcePresentation: {
        guideline: {
          title: "Pancreatic Adenocarcinoma",
          detail: "Version 2.2026 (April 22, 2026)",
        },
      },
    });

    expect(screen.getAllByText("Pancreatic Adenocarcinoma")).not.toHaveLength(
      0,
    );
    expect(screen.getByText("Version 2.2026 (April 22, 2026)")).toBeTruthy();
    expect(screen.queryByText("Authorized guideline package")).toBeNull();
    expect(screen.queryByText("guideline · unknown")).toBeNull();
  });

  it("keeps technical provenance collapsed and condition context explicit", () => {
    renderWorkspace({ conditionContext: "Metastatic colorectal cancer" });

    expect(screen.getByText("Metastatic colorectal cancer")).toBeTruthy();
    const provenance = screen.getByText("Provenance").closest("details");
    expect(provenance).toBeTruthy();
    expect(provenance?.open).toBe(false);
    expect(screen.queryByText("Current report")).toBeNull();
    expect(screen.queryByText("Completed")).toBeNull();
    expect(screen.getByText(/unverified ai draft/i)).toBeTruthy();
    expect(
      screen.queryByText(/generated by an artificial intelligence system/i),
    ).toBeNull();
  });

  it("maps retired gaps and provenance links into the simplified sections", () => {
    const { unmount } = renderWorkspace({
      entry: "/report?view=simple&section=gaps",
    });
    expect(
      screen
        .getByRole("button", { name: "Questions and actions" })
        .getAttribute("aria-current"),
    ).toBe("page");
    unmount();

    renderWorkspace({ entry: "/report?view=simple&section=provenance" });
    expect(
      screen
        .getByRole("button", { name: "Evidence and sources" })
        .getAttribute("aria-current"),
    ).toBe("page");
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
    expect(text).not.toContain("Governed patient snapshot");
    expect(text).toContain("Only the supplied governed snapshot was assessed.");
  });

  it("renders governed report prose eagerly as fluid, structure-safe markdown", () => {
    renderWorkspace({
      reportManifest: {
        ...manifest,
        bottomLine:
          "Review **treatment options** and the following steps:\n\n- Confirm staging\n- Discuss timing",
        keyFindings: [
          {
            id: "finding-markdown",
            statement:
              "# The **documented finding** needs review.\n- This must stay one finding",
            priority: "high",
            certainty: "high",
            evidenceRefs: ["patient:record-1"],
          },
        ],
        dataGaps: [
          {
            id: "gap-markdown",
            title: "Final stage is missing",
            details: "The **final stage** is not documented.",
            priority: "high",
            evidenceRefs: [],
          },
        ],
        discussionItems: [
          {
            id: "question-markdown",
            question:
              "<h2>Injected heading</h2>Should **staging information** be confirmed? ![scan](https://example.org/scan.png)",
            priority: "high",
            evidenceRefs: ["guideline:section-1"],
          },
        ],
        limitations: ["Only the **governed snapshot** was assessed."],
      },
    });

    expect(screen.getByText("treatment options").tagName).toBe("STRONG");
    expect(screen.getByText("documented finding").tagName).toBe("STRONG");
    expect(screen.getByText("Confirm staging").closest("ul")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /documented finding/i })).toBe(
      null,
    );
    expect(screen.queryByRole("heading", { name: /injected heading/i })).toBe(
      null,
    );
    expect(screen.queryByRole("img", { name: "scan" })).toBeNull();
    expect(
      screen.getByText(/This must stay one finding/).closest("ul"),
    ).toBeNull();

    const bottomLine = screen.getByTestId("analysis-report-bottom-line");
    expect(bottomLine.className).toContain("w-full");
    expect(bottomLine.className).toContain("max-w-none");
    expect(bottomLine.className).not.toContain("max-w-3xl");
  });
});

describe("localized clinical interpretation", () => {
  it.each(["es", "ar"] as const)(
    "uses translated safety and interpretation labels for %s",
    async (language) => {
      const { getMergedDictionary } = await import(
        "~/lib/i18n/dictionaries.sync.server"
      );
      const dictionary = getMergedDictionary(language);
      const copy = dictionary.common.analysisReportWorkspace;
      const exported = buildAnalysisReportPlainText(
        { ...manifest, language },
        copy,
      );
      expect(exported).toContain(copy.clinicianReviewWarning);
      expect(exported).toContain(copy.interpretation.high);
      render(
        <MemoryRouter>
          <I18nProvider dictionary={dictionary} language={language}>
            <AnalysisReportWorkspace
              title="Synthetic report"
              compatibility="current"
              manifest={{ ...manifest, language }}
              labels={copy}
              defaultView="clinical"
            />
          </I18nProvider>
        </MemoryRouter>,
      );
      expect(
        await screen.findByText(copy.clinicianReviewWarning, { exact: false }),
      ).toBeTruthy();
      expect(
        screen.getByText(`${copy.priority}: ${copy.interpretation.high}`, {
          exact: false,
        }),
      ).toBeTruthy();
      expect(
        screen.getByText(`${copy.certainty}: ${copy.interpretation.high}`, {
          exact: false,
        }),
      ).toBeTruthy();
    },
  );
});
