import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("dashboard UI safety contracts", () => {
  it("keeps mobile dashboard identity and desktop consent actions visible", () => {
    const admin = source("app/routes/admin/dashboard.tsx");
    const caregiver = source("app/routes/dashboard/support.tsx");

    expect(admin).toContain('mobilePresentation="content"');
    expect(caregiver).toContain('mobilePresentation="content"');
    expect(admin).toContain('className="w-full table-fixed"');
    expect(admin).not.toContain('className="min-w-[860px]"');
  });

  it("uses the shared alert dialog for managed-patient deletion", () => {
    const caregiver = source("app/routes/dashboard/support.tsx");

    expect(caregiver).toContain("<AlertDialogTrigger asChild>");
    expect(caregiver).not.toContain("window.confirm");
  });

  it("allows patient overview cards to use their natural content height", () => {
    const patient = source("app/routes/dashboard/index.tsx");

    expect(patient).not.toContain('<Card className="h-full">');
  });

  it("keeps route-level containers and fixed major columns out of dashboards", () => {
    const dashboardRouteDirectory = join(process.cwd(), "app/routes/dashboard");
    const routeFiles = readdirSync(dashboardRouteDirectory, {
      recursive: true,
    }).filter(
      (path): path is string =>
        typeof path === "string" && /\.(?:ts|tsx)$/.test(path),
    );

    for (const routeFile of routeFiles) {
      expect(source(join("app/routes/dashboard", routeFile))).not.toContain(
        "<Container",
      );
    }

    const majorLayoutRoutes = [
      "app/routes/dashboard/assistant.tsx",
      "app/routes/dashboard/deep-search.tsx",
      "app/routes/dashboard/research-contribution.tsx",
      "app/components/messaging/redesign/conversation-layout.tsx",
    ];
    const forbiddenMajorColumns = [
      "lg:grid-cols-[minmax(16rem,22rem)",
      "lg:grid-cols-[minmax(18rem,24rem)",
      "lg:grid-cols-[360px,1fr]",
      "xl:grid-cols-[280px,1fr]",
      "md:grid-cols-[220px,1fr]",
      "lg:grid-cols-[320px_1fr]",
      "xl:grid-cols-[360px_1fr]",
    ];

    for (const route of majorLayoutRoutes) {
      const routeSource = source(route);
      expect(routeSource).toContain("DASHBOARD_SPLIT_PANE_CLASS_NAME");
      for (const forbidden of forbiddenMajorColumns) {
        expect(routeSource).not.toContain(forbidden);
      }
    }

    expect(
      source("app/routes/dashboard/support.patients.$patientId/assistant.tsx"),
    ).toContain("AssistantWorkspaceRoute");
    const tumorBoard = source("app/routes/dashboard/molecular-tumor-board.tsx");
    expect(tumorBoard).not.toContain("DASHBOARD_SPLIT_PANE_CLASS_NAME");
    expect(tumorBoard).toContain('className="max-w-xl space-y-6 print:hidden"');
  });
});
