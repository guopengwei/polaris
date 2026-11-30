import type { Row, Table } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

let isMobile = true;

vi.mock("~/hooks/use-mobile", () => ({
  useIsMobile: () => isMobile,
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: { messages: { noResultsFound: "No results" } },
  }),
}));

vi.mock("~/components/admin/data-table", () => ({
  DataTable: () => <div data-testid="desktop-table" />,
}));

import { ResponsiveDataTable } from "~/components/admin/mobile-data-cards";
import { AuthenticatedAppBar } from "~/components/layout/authenticated-app-bar";
import { Container } from "~/components/layout/container";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { MobileRecord, MobileRecordField } from "~/components/ui/data-table";
import { MetricStrip, MetricStripItem } from "~/components/ui/metric-strip";
import { MobilePageSummary } from "~/components/ui/mobile-page-summary";

describe("authenticated mobile content primitives", () => {
  beforeEach(() => {
    isMobile = true;
  });

  it("uses the compact authenticated page gutter scale", () => {
    render(<Container padding="app" data-testid="container" />);

    expect(screen.getByTestId("container").className).toContain("px-3");
    expect(screen.getByTestId("container").className).toContain("sm:px-6");
    expect(screen.getByTestId("container").className).toContain("lg:px-8");
  });

  it("keeps shell headings semantic without duplicating them on phones", () => {
    render(
      <PageHeader
        title="Documents"
        description="Review your medical documents"
        mobilePresentation="shell"
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Documents" }).className,
    ).toContain("sr-only");
    expect(
      screen.getByText("Review your medical documents").className,
    ).toContain("sr-only");
  });

  it("uses 16px card spacing on phones and 24px on larger screens", () => {
    render(
      <Card data-testid="card">
        <CardContent data-testid="content">Content</CardContent>
      </Card>,
    );

    expect(screen.getByTestId("card").className).toContain("py-4");
    expect(screen.getByTestId("card").className).toContain("md:py-6");
    expect(
      screen.getByTestId("card").getAttribute("data-mobile-presentation"),
    ).toBe("content");
    expect(screen.getByTestId("content").className).toContain("px-4");
    expect(screen.getByTestId("content").className).toContain("md:px-6");
  });

  it("renders one flat compact app bar with a route title and account action", () => {
    render(
      <AuthenticatedAppBar
        leading={<button type="button">Menu</button>}
        title="Timeline"
        accountAction={<button type="button">Account</button>}
      />,
    );

    const header = screen.getByRole("banner");
    expect(header.getAttribute("data-slot")).toBe("authenticated-app-bar");
    expect(screen.getByText("Timeline")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Menu" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Account" })).not.toBeNull();
  });

  it("renders the page summary as an inline priority strip", () => {
    render(
      <MemoryRouter>
        <MobilePageSummary
          summary="One report needs review"
          nextStepLabel="Review"
          nextStepTo="/review"
        />
      </MemoryRouter>,
    );

    const summary = screen.getByText("One report needs review").parentElement;
    expect(summary?.getAttribute("data-slot")).toBe("mobile-page-summary");
    expect(summary?.closest('[data-slot="card"]')).toBeNull();
    expect(
      screen.getByRole("link", { name: /Review/ }).className,
    ).not.toContain("w-full");
  });

  it("lays metrics out as divided strip items", () => {
    render(
      <MetricStrip>
        <MetricStripItem label="Documents" value={8} />
        <MetricStripItem label="Tasks" value={3} />
      </MetricStrip>,
    );

    expect(screen.getByRole("list").className).toContain("grid-cols-2");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(
      screen.getByText("Documents").closest('[role="listitem"]')?.className,
    ).toContain("border-border");
  });

  it("activates clickable mobile records using Enter and Space", async () => {
    const activate = vi.fn();
    const user = userEvent.setup();
    render(<MobileRecord onClick={activate}>Open record</MobileRecord>);
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Open record" }),
    );
    await user.keyboard("{Enter} ");
    expect(activate).toHaveBeenCalledTimes(2);
  });

  it("renders mobile records and fields as divided content rows", () => {
    render(
      <MobileRecord>
        <MobileRecordField label="Status" value="Ready" />
        <MobileRecordField label="Owner" value="Clinical team" />
      </MobileRecord>,
    );

    expect(
      screen.getByText("Status").closest('[data-slot="mobile-record"]'),
    ).toBe(screen.getByText("Owner").closest('[data-slot="mobile-record"]'));
    expect(
      screen.getByText("Owner").closest('[data-slot="mobile-record"]')
        ?.className,
    ).toContain("divide-y");
    expect(
      screen.getByText("Owner").closest('[data-slot="mobile-record"]')
        ?.className,
    ).toContain("md:hidden");
  });

  it("switches ResponsiveDataTable between mobile rows and the desktop table", () => {
    const row = { id: "row-1" } as Row<{ name: string }>;
    const table = {
      getRowModel: () => ({ rows: [row] }),
    } as unknown as Table<{ name: string }>;
    const renderMobileRow = vi.fn(() => <div>Mobile row</div>);

    const { rerender } = render(
      <ResponsiveDataTable
        columns={[]}
        table={table}
        renderMobileRow={renderMobileRow}
      />,
    );

    expect(screen.getByText("Mobile row")).not.toBeNull();
    expect(renderMobileRow).toHaveBeenCalledWith(row);
    expect(screen.queryByTestId("desktop-table")).toBeNull();

    isMobile = false;
    rerender(
      <ResponsiveDataTable
        columns={[]}
        table={table}
        renderMobileRow={renderMobileRow}
      />,
    );

    expect(screen.getByTestId("desktop-table")).not.toBeNull();
  });
});
