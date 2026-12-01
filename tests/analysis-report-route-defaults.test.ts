import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { getWorkspacePresentation } from "~/lib/second-opinion/workspace";

function routeSource(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8");
}

function expectUntitledProductSection(source: string, sectionId: string) {
  expect(source).toMatch(
    new RegExp(`id: "${sectionId}",[\\s\\S]*?showTitle: false`),
  );
}

describe("analysis report route audience defaults", () => {
  it("renders trial cards directly without generic report view modes", () => {
    const patientTrials = routeSource("app/routes/dashboard/trials.tsx");
    const supportTrials = routeSource(
      "app/routes/dashboard/support.patients.$patientId/trials.tsx",
    );

    expect(patientTrials).toContain("<TrialsGroupedGrid");
    expect(patientTrials).not.toContain("VersionedAnalysisReportWorkspace");
    expect(supportTrials).toContain("<TrialsList");
    expect(supportTrials).not.toContain("VersionedAnalysisReportWorkspace");
  });

  it("routes governed analysis surfaces through the shared report workspace", () => {
    const reportSurfaceSources = [
      "app/routes/dashboard/guidelines.tsx",
      "app/components/second-opinion/second-opinion-workspace.tsx",
      "app/routes/dashboard/molecular-tumor-board.tsx",
      "app/components/guideline/CaregiverGuidelinesContent.tsx",
      "app/routes/dashboard/support.patients.$patientId/second-opinion.tsx",
      "app/routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
    ];

    for (const sourcePath of reportSurfaceSources) {
      expect(routeSource(sourcePath), sourcePath).toContain(
        "<VersionedAnalysisReportWorkspace",
      );
    }
  });

  it("keeps deep search as a standalone report instead of an analysis workspace", () => {
    const deepSearchSources = [
      "app/routes/dashboard/deep-search.tsx",
      "app/routes/dashboard/support.patients.$patientId/deep-search.tsx",
    ];

    for (const sourcePath of deepSearchSources) {
      expect(routeSource(sourcePath), sourcePath).not.toContain(
        "VersionedAnalysisReportWorkspace",
      );
    }
  });

  it("organizes deep search into new-search and previous-searches tabs", () => {
    const deepSearchSources = [
      "app/routes/dashboard/deep-search.tsx",
      "app/routes/dashboard/support.patients.$patientId/deep-search.tsx",
    ];

    for (const sourcePath of deepSearchSources) {
      const source = routeSource(sourcePath);
      expect(source, sourcePath).toMatch(/<TabsTrigger\s+value="new-search"/);
      expect(source, sourcePath).toMatch(
        /<TabsTrigger\s+value="previous-searches"/,
      );
      expect(source, sourcePath).toMatch(/<TabsContent\s+value="new-search"/);
      expect(source, sourcePath).toMatch(
        /<TabsContent\s+value="previous-searches"/,
      );
      expect(source, sourcePath).not.toContain("md:max-w-xl");
      expect(source, sourcePath).not.toContain("max-w-3xl");
    }
  });

  it("defaults every direct patient report workspace to simple view", () => {
    expect(routeSource("app/routes/dashboard/guidelines.tsx")).toContain(
      'defaultView="simple"',
    );
    expect(getWorkspacePresentation({ kind: "patient" }).defaultView).toBe(
      "simple",
    );
  });

  it("defaults managed and support report workspaces to clinical view", () => {
    expect(
      getWorkspacePresentation({ kind: "proxy", patientId: "fixture" })
        .defaultView,
    ).toBe("clinical");
    const caregiverWorkspaceSources = [
      "app/components/guideline/CaregiverGuidelinesContent.tsx",
      "app/routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
      "app/routes/dashboard/support.patients.$patientId/second-opinion.tsx",
    ];

    for (const sourcePath of caregiverWorkspaceSources) {
      expect(routeSource(sourcePath), sourcePath).toContain(
        'defaultView="clinical"',
      );
    }
  });

  it("embeds the molecular tumor board workspace in its existing report card", () => {
    const source = routeSource(
      "app/routes/dashboard/molecular-tumor-board.tsx",
    );

    expect(source).toMatch(
      /<VersionedAnalysisReportWorkspace[\s\S]*?embeddedInReportCard/,
    );
    expect(source).toMatch(
      /<VersionedAnalysisReportWorkspace[\s\S]*?exclusiveClinicalView/,
    );
    expect(source).toMatch(/id: "tumor-board-report",[\s\S]*?showTitle: false/);
  });

  it("uses one structured MTB view and audience-specific trial links", () => {
    const source = routeSource(
      "app/routes/dashboard/molecular-tumor-board.tsx",
    );
    expect(source).toContain("<MtbStructuredReport");
    expect(source).not.toContain("ReportViewModeToggle");
    expect(source).not.toContain('searchParams.get("view")');
    expect(source).toContain("patientRoutes.trials()");
    expect(
      routeSource(
        "app/routes/dashboard/managed-patients.$proxyPatientId/molecular-tumor-board.tsx",
      ),
    ).toContain("managedPatientRoutes.trials(proxyPatientId)");
    expect(
      routeSource(
        "app/routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
      ),
    ).toContain("supportPatientRoutes.trials(patientId)");
  });

  it("gives the molecular tumor board report the full dashboard width", () => {
    const source = routeSource(
      "app/routes/dashboard/molecular-tumor-board.tsx",
    );

    expect(source).not.toContain("DASHBOARD_SPLIT_PANE_CLASS_NAME");
    expect(source).toContain('<div className="space-y-6">');
    expect(source).toContain('className="max-w-xl space-y-6 print:hidden"');
  });

  it("presents guideline clinical detail without nesting a second report shell", () => {
    const source = routeSource("app/routes/dashboard/guidelines.tsx");

    expect(source).toMatch(
      /<VersionedAnalysisReportWorkspace[\s\S]*?exclusiveClinicalView/,
    );
    expect(source).toMatch(
      /<GuidelineAnalysisCard[\s\S]*?presentation="clinical-section"/,
    );
    expect(source).toMatch(/id: "clinical-report",[\s\S]*?showTitle: false/);
  });

  it("suppresses repeated clinical-section headings across report routes", () => {
    const sections = [
      [
        "app/components/guideline/CaregiverGuidelinesContent.tsx",
        "clinical-report",
      ],
      [
        "app/routes/dashboard/support.patients.$patientId/second-opinion.tsx",
        "clinical-report",
      ],
      [
        "app/routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
        "tumor-board-report",
      ],
    ] as const;

    for (const [sourcePath, sectionId] of sections) {
      expectUntitledProductSection(routeSource(sourcePath), sectionId);
    }
  });

  it("adapts report viewers that already own their presentation chrome", () => {
    const supportSecondOpinion = routeSource(
      "app/routes/dashboard/support.patients.$patientId/second-opinion.tsx",
    );
    const supportTumorBoard = routeSource(
      "app/routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
    );

    expect(supportSecondOpinion).toMatch(
      /<SecondOpinionReport[\s\S]*?embeddedInWorkspace/,
    );
    expect(supportTumorBoard).toMatch(
      /<VersionedAnalysisReportWorkspace[\s\S]*?embeddedInReportCard/,
    );
  });
});
