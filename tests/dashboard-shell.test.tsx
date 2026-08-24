import { render, screen } from "@testing-library/react";
import type { CSSProperties, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/components/ui/sidebar", () => ({
  SidebarProvider: ({
    children,
    style,
    defaultOpen,
  }: {
    children: ReactNode;
    style: CSSProperties;
    defaultOpen: boolean;
  }) => (
    <div
      data-slot="sidebar-provider"
      data-default-open={String(defaultOpen)}
      style={style}
    >
      {children}
    </div>
  ),
  SidebarInset: ({
    children,
    ...props
  }: {
    children: ReactNode;
    className?: string;
  }) => (
    <main data-slot="sidebar-inset" {...props}>
      {children}
    </main>
  ),
}));

import {
  DashboardPage,
  DashboardShell,
} from "~/components/layout/dashboard-shell";

describe("DashboardShell interface", () => {
  it("owns one navigation provider, inset, fluid viewport, gutters, and safe area", () => {
    const { container } = render(
      <DashboardShell
        navigation={<aside>Navigation</aside>}
        topBar={<header>Top bar</header>}
        bottomNavigation={<nav>Bottom navigation</nav>}
      >
        <section>Content</section>
      </DashboardShell>,
    );

    expect(
      container.querySelectorAll('[data-slot="sidebar-provider"]'),
    ).toHaveLength(1);
    expect(
      container.querySelectorAll('[data-slot="sidebar-inset"]'),
    ).toHaveLength(1);
    expect(
      container.querySelectorAll('[data-slot="dashboard-content"]'),
    ).toHaveLength(1);

    const provider = container.querySelector<HTMLElement>(
      '[data-slot="sidebar-provider"]',
    );
    expect(provider?.dataset.defaultOpen).toBe("true");
    expect(provider?.style.getPropertyValue("--sidebar-width")).toBe(
      "clamp(12rem, 15vw, 14rem)",
    );
    expect(provider?.style.getPropertyValue("--sidebar-width-icon")).toBe(
      "3.5rem",
    );

    const content = container.querySelector<HTMLElement>(
      '[data-slot="dashboard-content"]',
    );
    expect(content?.className).toContain("w-full");
    expect(content?.className).toContain("px-3");
    expect(content?.className).toContain("sm:px-6");
    expect(content?.className).toContain("lg:px-8");
    expect(content?.className).toContain("safe-area-inset-bottom");
    expect(content?.className).not.toContain("max-w-");
  });

  it("distinguishes flow, canvas, fluid, and reader pages", () => {
    render(
      <>
        <DashboardPage>Flow</DashboardPage>
        <DashboardPage presentation="canvas">Canvas</DashboardPage>
        <DashboardPage measure="reader">Reader</DashboardPage>
      </>,
    );

    expect(screen.getByText("Flow").getAttribute("data-presentation")).toBe(
      "flow",
    );
    expect(screen.getByText("Flow").getAttribute("data-measure")).toBe("fluid");
    expect(screen.getByText("Canvas").className).toContain("min-h-0");
    expect(screen.getByText("Canvas").className).toContain("overflow-hidden");
    expect(screen.getByText("Reader").className).toContain("max-w-4xl");
  });
});
