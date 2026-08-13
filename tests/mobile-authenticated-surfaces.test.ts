import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("authenticated mobile surface policy", () => {
  it("uses compact app gutters and spacing in each authenticated shell", () => {
    const dashboardLayout = source("app/routes/dashboard/layout.tsx");
    const adminLayout = source("app/routes/admin/layout.tsx");
    const settingsLayout = source("app/routes/layout.tsx");

    for (const layout of [dashboardLayout, adminLayout, settingsLayout]) {
      expect(layout).toContain('padding="app"');
    }
    expect(dashboardLayout).toContain("gap-4 py-4");
    expect(adminLayout).toContain("gap-4 py-4");
    expect(settingsLayout).toContain("data-authenticated-surface");
  });

  it("shares the safe-area-aware full-canvas contract across chat surfaces", () => {
    const canvas = source("app/components/layout/mobile-content-canvas.ts");
    const assistant = source("app/routes/dashboard/assistant.tsx");
    const messaging = source(
      "app/components/messaging/redesign/conversation-layout.tsx",
    );

    expect(canvas).toContain("100dvh-7rem");
    expect(canvas).toContain("safe-area-inset-bottom");
    expect(assistant).toContain("MOBILE_CONTENT_CANVAS_CLASS_NAME");
    expect(messaging).toContain("MOBILE_CONTENT_CANVAS_CLASS_NAME");
    expect(assistant).toContain("AssistantMobileSessions");
  });

  it("uses mobile records and accessible overflow actions for datasets", () => {
    const documents = source("app/components/documents/documents-client.tsx");
    const adminTable = source("app/components/admin/mobile-data-cards.tsx");
    const billing = source("app/routes/dashboard/billing.tsx");
    const audit = source("app/routes/admin.audit-log.tsx");
    const supportSelfReports = source(
      "app/routes/dashboard/support.patients.$patientId/self-reports.tsx",
    );
    const supportTimeline = source(
      "app/routes/dashboard/support.patients.$patientId/timeline.tsx",
    );

    expect(documents).toContain("<MobileRecord");
    expect(documents).toContain("<DropdownMenu");
    expect(documents).toContain(
      "aria-label={translations.common.actions.more}",
    );
    expect(adminTable).toContain("renderMobileRow");
    expect(adminTable).not.toContain("renderCard");
    expect(billing).toContain("<MobileRecord");
    expect(audit).toContain("<MobileRecord");
    expect(audit).toContain("<MetricStrip>");
    expect(supportSelfReports).toContain("<MobileRecord");
    expect(supportTimeline).toContain("<MobileRecord");
  });

  it("keeps the complete support navigation available through a sheet", () => {
    const navigation = source(
      "app/components/caregiver/workspace/workspace-mobile-nav.tsx",
    );

    expect(navigation).toContain("<Sheet");
    expect(navigation).toContain("<WorkspaceSidebar");
    expect(navigation).not.toContain("overflow-x-auto");
  });

  it("preserves framed presentation for clinical processing states", () => {
    const progressCards = [
      "app/components/patient/deep-search/ProgressCard.tsx",
      "app/components/patient/guideline/GuidelineAnalysisProgressCard.tsx",
      "app/components/patient/molecular-tumor-board/MtbGenerationCard.tsx",
      "app/components/patient/second-opinion/SecondOpinionProgressCard.tsx",
    ];

    for (const path of progressCards) {
      expect(source(path)).toContain('mobilePresentation="card"');
    }

    expect(
      source("app/components/dashboard/trials/TrialsPageSections.tsx"),
    ).toContain('mobilePresentation="card"');
    expect(
      source("app/components/patient/caregivers/permission-request-card.tsx"),
    ).toContain('mobilePresentation="card"');
  });

  it("keeps clinical report actions compact and available through overflow", () => {
    const reportActions = source(
      "app/components/reports/report-action-menu.tsx",
    );
    const clinicalSurfaces = [
      "app/components/dashboard/guidelines/GuidelineAnalysisCard.tsx",
      "app/routes/dashboard/trials.tsx",
      "app/routes/dashboard/deep-search.tsx",
      "app/routes/dashboard/second-opinion.tsx",
      "app/routes/dashboard/molecular-tumor-board.tsx",
    ];

    expect(reportActions).toContain("<DropdownMenu");
    expect(reportActions).toContain('className="sr-only sm:not-sr-only"');
    expect(reportActions).toContain("rounded-e-none");
    expect(reportActions).toContain("rounded-s-none border-s-0");

    for (const path of clinicalSurfaces) {
      expect(source(path)).toContain("<ReportActionMenu");
    }
  });
});
