import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const routes = readFileSync(join(process.cwd(), "app/routes.ts"), "utf8");

describe("dashboard route configuration", () => {
  it("keeps support-patient URLs in a standalone authenticated shell", () => {
    const dashboardShellStart = routes.indexOf("const dashboardRoutes");
    const supportShellStart = routes.indexOf(
      "const dashboardSupportPatientRoutes",
    );
    const managedShellStart = routes.indexOf(
      "const dashboardManagedPatientRoutes",
    );

    expect(dashboardShellStart).toBeGreaterThanOrEqual(0);
    expect(supportShellStart).toBeGreaterThan(dashboardShellStart);
    expect(supportShellStart).toBeLessThan(managedShellStart);
    expect(routes.slice(dashboardShellStart, supportShellStart)).not.toContain(
      '"support/patients/:patientId"',
    );
    expect(routes.slice(supportShellStart, managedShellStart)).toContain(
      '"support/patients/:patientId"',
    );
    expect(routes).toContain("...dashboardSupportPatientRoutes");
  });

  it("preserves every support-patient child route module", () => {
    const routeModules = [
      "summary.tsx",
      "timeline.tsx",
      "biomarkers.tsx",
      "documents.tsx",
      "documents.$documentId.preview.tsx",
      "messages.tsx",
      "tasks.tsx",
      "tasks.$taskId.activity.ts",
      "guidelines.tsx",
      "trials.tsx",
      "trial-candidate-assessments.$assessmentId.tsx",
      "second-opinion.tsx",
      "deep-search.tsx",
      "molecular-tumor-board.tsx",
      "assistant.tsx",
      "self-reports.tsx",
      "access.tsx",
      "research-contribution.receipt.$consentId.tsx",
      "research-contribution.tsx",
    ];

    for (const module of routeModules) {
      expect(routes).toContain(
        `routes/dashboard/support.patients.$patientId/${module}`,
      );
    }
  });
});
