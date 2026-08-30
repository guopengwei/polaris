import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const MAIN_OWNERS = [
  "app/components/auth-layout.tsx",
  "app/components/error-boundary.tsx",
  "app/components/public-shell.tsx",
  "app/routes/layout.tsx",
  "app/routes/upload.managed-patient.$token.tsx",
] as const;

describe("document landmark and heading contracts", () => {
  it("keeps main landmarks in document shell owners with the skip target", () => {
    for (const file of MAIN_OWNERS) {
      const source = readFileSync(file, "utf8");
      expect(source, file).toContain("<main");
      expect(source, file).toContain('id="app-main-content"');
      expect(source, file).toContain("tabIndex={-1}");
    }

    const root = readFileSync("app/root.tsx", "utf8");
    expect(root).toContain('href="#app-main-content"');
  });

  it("uses child headings inside patient workspaces", () => {
    const trialRoute = readFileSync(
      "app/routes/dashboard/support.patients.$patientId/trials.tsx",
      "utf8",
    );
    const secondOpinion = readFileSync(
      "app/routes/dashboard/support.patients.$patientId/second-opinion.tsx",
      "utf8",
    );
    const tumorBoard = readFileSync(
      "app/routes/dashboard/support.patients.$patientId/molecular-tumor-board.tsx",
      "utf8",
    );
    expect(trialRoute).toContain('headingLevel="h2"');
    expect(secondOpinion).toContain('headingLevel="h2"');
    expect(tumorBoard).toContain('headingLevel="h2"');
    expect(
      readFileSync("app/components/reports/PrintReportHeader.tsx", "utf8"),
    ).not.toContain("<h1");
  });

  it("keeps admin content inside the authenticated shell landmark", () => {
    const adminLayout = readFileSync("app/routes/admin/layout.tsx", "utf8");
    expect(adminLayout).not.toContain("<main");
    expect(adminLayout).not.toContain('id="app-main-content"');
  });
});
