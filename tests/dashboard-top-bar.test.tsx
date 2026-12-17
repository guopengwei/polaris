import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/components/color-scheme-toggle", () => ({
  ColorSchemeToggle: () => <button type="button">Theme</button>,
}));

vi.mock("~/components/layout/breadcrumbs", () => ({
  Breadcrumbs: () => <span>Home</span>,
}));

vi.mock("~/components/ui/mobile-back-button", () => ({
  MobileBackButton: () => <button type="button">Back</button>,
}));

vi.mock("~/components/ui/sidebar", () => ({
  SidebarTrigger: () => <button type="button">Menu</button>,
}));

vi.mock("~/components/user-nav", () => ({
  UserNav: () => <button type="button">Account</button>,
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      sidebar: { patientHub: "Patient Hub" },
      bottomNav: { items: { todos: "Tasks" } },
    },
  }),
}));

import { DashboardTopBar } from "~/components/layout/dashboard-top-bar";

describe("DashboardTopBar", () => {
  it("keeps compact clinical context available on mobile", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <DashboardTopBar mobileContext={<p>Patient context</p>}>
          <p>Desktop context</p>
        </DashboardTopBar>
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Patient context").closest("section")?.tabIndex,
    ).toBe(0);
    expect(
      container
        .querySelector('[data-slot="dashboard-mobile-context"]')
        ?.classList.contains("md:hidden"),
    ).toBe(true);
    expect(
      container
        .querySelector('[data-slot="dashboard-desktop-context"]')
        ?.classList.contains("md:block"),
    ).toBe(true);
  });

  it("treats a role-specific landing page as a mobile navigation root", () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/support"]}>
        <DashboardTopBar mobileRootPaths={["/dashboard/support"]} />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole("button", { name: "Menu" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
  });
});
