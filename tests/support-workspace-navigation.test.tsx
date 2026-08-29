import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

const tabs = {
  summary: "Summary",
  documents: "Documents",
  messages: "Messages",
  tasks: "Tasks",
  reports: "Reports",
  "professional-tools": "Professional tools",
  access: "Access",
  "research-contribution": "Research contribution",
  guidelines: "Guidelines",
  trials: "Trials",
  biomarkers: "Biomarkers",
  timeline: "Timeline",
  assistant: "Assistant",
  "self-reports": "Self reports",
  "deep-search": "Deep search",
  "second-opinion": "Second opinion",
  "molecular-tumor-board": "Molecular tumor board",
};

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      caregiver: { professionalTools: { title: "Professional tools" } },
    },
    supportWorkspace: {
      layout: {
        tabs,
        categories: {
          overview: "Overview",
          care: "Care coordination",
          clinical: "Clinical analysis",
          aiTools: "AI intelligence",
          settings: "Settings",
        },
      },
    },
  }),
}));

import { WorkspaceSidebar } from "~/components/caregiver/workspace/workspace-sidebar";

describe("support workspace navigation", () => {
  it("renders one categorized hierarchy with dynamic tabs, active state, and unread counts", () => {
    render(
      <MemoryRouter>
        <WorkspaceSidebar
          patientId="patient-7"
          currentTab="messages"
          tabs={["summary", "documents", "messages"]}
          unreadCounts={{ messages: 4, tasks: 9 }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Overview")).toBeTruthy();
    expect(screen.getByText("Care coordination")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Tasks/ })).toBeNull();
    expect(
      screen
        .getByRole("link", { name: /Messages/ })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByText("4")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Documents/ }).getAttribute("href"),
    ).toBe("/dashboard/support/patients/patient-7/documents");
  });

  it("uses one standalone shell with Support Hub breadcrumbs and no nested rail", () => {
    const layout = readFileSync(
      join(
        process.cwd(),
        "app/routes/dashboard/support.patients.$patientId/_layout.tsx",
      ),
      "utf8",
    );

    expect(layout).toContain("<DashboardShell");
    expect(layout).toContain("<SupportPatientSidebar");
    expect(layout).toContain('mode="support-patient"');
    expect(layout).toContain("supportRoutes.hub()");
    const breadcrumbs = readFileSync(
      join(process.cwd(), "app/components/layout/breadcrumbs.tsx"),
      "utf8",
    );
    expect(breadcrumbs).toContain("supportTabTitle");
    expect(layout).not.toContain("<WorkspaceMobileNav");
    expect(layout).not.toContain("<aside");
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
