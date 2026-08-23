import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function routeSource(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("analysis report route audience defaults", () => {
  it("routes governed analysis surfaces through the shared report workspace", () => {
    const reportSurfaceSources = [
      "app/routes/dashboard/guidelines.tsx",
      "app/routes/dashboard/second-opinion.tsx",
      "app/routes/dashboard/trials.tsx",
      "app/routes/dashboard/molecular-tumor-board.tsx",
      "app/components/guideline/CaregiverGuidelinesContent.tsx",
      "app/routes/dashboard/support.patients.$patientId/second-opinion.tsx",
      "app/routes/dashboard/support.patients.$patientId/trials.tsx",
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
    expect(routeSource("app/routes/dashboard/trials.tsx")).toContain(
      'defaultView={proxyPatientId ? "clinical" : "simple"}',
    );
    expect(routeSource("app/routes/dashboard/second-opinion.tsx")).toContain(
      'defaultView={proxyPatientId ? "clinical" : "simple"}',
    );
  });

  it("defaults managed and support report workspaces to clinical view", () => {
    const caregiverWorkspaceSources = [
      "app/components/guideline/CaregiverGuidelinesContent.tsx",
      "app/routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
      "app/routes/dashboard/support.patients.$patientId/second-opinion.tsx",
      "app/routes/dashboard/support.patients.$patientId/trials.tsx",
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
});
