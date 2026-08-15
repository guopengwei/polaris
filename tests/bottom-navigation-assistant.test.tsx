import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

const setOpenMobile = vi.hoisted(() => vi.fn());

vi.mock("~/components/ui/sidebar", () => ({
  useSidebar: () => ({ setOpenMobile }),
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      bottomNav: {
        ariaLabel: "Mobile bottom navigation",
        items: {
          home: "Home",
          assistant: "Assistant",
          documents: "Records",
          todos: "Tasks",
          messages: "Messages",
          patients: "Patients",
          more: "More",
        },
      },
    },
  }),
}));

import { BottomNavigation } from "~/components/ui/bottom-navigation";

function orderedItemLabels() {
  const navigation = screen.getByRole("navigation", {
    name: "Mobile bottom navigation",
  });
  return Array.from(navigation.querySelectorAll("a, button"), (item) =>
    item.textContent?.trim(),
  );
}

describe("BottomNavigation Assistant shortcut", () => {
  it("places Assistant in the center of the patient navigation and marks it current", () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/assistant"]}>
        <BottomNavigation userRole="patient" />
      </MemoryRouter>,
    );

    expect(orderedItemLabels()).toEqual([
      "Home",
      "Records",
      "Assistant",
      "Tasks",
      "More",
    ]);

    const assistant = screen.getByRole("link", { name: "Assistant" });
    expect(assistant.getAttribute("href")).toBe("/dashboard/assistant");
    expect(assistant.getAttribute("aria-current")).toBe("page");
    expect(assistant.className).toContain("flex-1");
    expect(assistant.className).not.toContain("-mt-3");
    expect(assistant.className).not.toContain("shadow-md");
  });

  it("builds the central Assistant shortcut from the managed-patient base path", () => {
    const basePath = "/dashboard/managed-patients/patient-7/";
    render(
      <MemoryRouter
        initialEntries={["/dashboard/managed-patients/patient-7/assistant"]}
      >
        <BottomNavigation userRole="proxy" basePath={basePath} />
      </MemoryRouter>,
    );

    expect(orderedItemLabels()).toEqual([
      "Home",
      "Records",
      "Assistant",
      "Tasks",
      "More",
    ]);

    const assistant = screen.getByRole("link", { name: "Assistant" });
    expect(assistant.getAttribute("href")).toBe(
      "/dashboard/managed-patients/patient-7/assistant",
    );
    expect(assistant.getAttribute("aria-current")).toBe("page");
  });

  it("does not add the patient Assistant shortcut to caregiver navigation", () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/support/patients"]}>
        <BottomNavigation userRole="caregiver" />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("link", { name: "Assistant" })).toBeNull();
  });

  it("keeps every caregiver destination inside the support workspace", () => {
    render(
      <MemoryRouter initialEntries={["/dashboard/support"]}>
        <BottomNavigation userRole="caregiver" />
      </MemoryRouter>,
    );

    expect(orderedItemLabels()).toEqual([
      "Home",
      "Patients",
      "Messages",
      "Tasks",
      "More",
    ]);
    expect(screen.queryByRole("link", { name: "Records" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "Home" }).getAttribute("href"),
    ).toBe("/dashboard/support");
  });
});
