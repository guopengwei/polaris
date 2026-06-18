import { fireEvent, render, screen } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";

import {
  type TimelineEvent,
  TimelineVisualization,
} from "~/components/ui/timeline-visualization";

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en" }),
  useTranslations: () => ({
    dashboard: {
      timeline: {
        actions: {
          exportCsv: "Export CSV",
        },
        csv: {
          headers: {
            date: "Date",
            description: "Description",
            status: "Status",
            title: "Title",
            type: "Type",
          },
        },
        dateAgo: {
          daysAgoTemplate: "{count} days ago",
          today: "Today",
        },
        dateRange: {
          all: "All",
          last1y: "Last year",
          last3m: "Last 3 months",
          last6m: "Last 6 months",
        },
        empty: "No events",
        eventTypes: {},
        filters: {
          label: "Filter",
        },
        pageTitle: "Timeline",
        severity: {},
        status: {},
      },
    },
  }),
}));

vi.mock("~/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

describe("TimelineVisualization date provenance", () => {
  it("uses provenance-aware display text instead of formatting fallback dates", () => {
    const events: Array<TimelineEvent & { dateDisplayText: string }> = [
      {
        id: "event-low",
        date: "2026-03-09",
        dateDisplayText: "Date unknown (Uploaded 2026-03-09)",
        title: "CBC reviewed",
        type: "test",
      },
    ];

    render(
      <TimelineVisualization
        events={events}
        exportable={false}
        showFilters={false}
      />,
    );

    expect(
      screen.getByText("Date unknown (Uploaded 2026-03-09)"),
    ).toBeDefined();
    expect(screen.queryByText("Mar 9, 2026")).toBeNull();
  });

  it("excludes unknown-date fallback events from clinical date-range filters", async () => {
    const today = new Date();
    const withinRangeDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    const events: TimelineEvent[] = [
      {
        id: "event-low",
        date: withinRangeDate,
        dateDisplayText: `Date unknown (Uploaded ${withinRangeDate})`,
        title: "Fallback-dated CBC",
        type: "test",
      },
      {
        id: "event-known",
        date: withinRangeDate,
        title: "Confirmed scan",
        type: "scan",
      },
    ];

    render(
      <TimelineVisualization
        events={events}
        exportable={false}
        showFilters={false}
      />,
    );

    expect(screen.getByText("Fallback-dated CBC")).toBeDefined();
    expect(screen.getByText("Confirmed scan")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Last 3 months" }));

    expect(screen.queryByText("Fallback-dated CBC")).toBeNull();
    expect(screen.getByText("Confirmed scan")).toBeDefined();
  });

  it("sorts unknown-date fallback events after known dated events", () => {
    const events: TimelineEvent[] = [
      {
        id: "event-low",
        date: "2026-03-09",
        dateDisplayText: "Date unknown (Uploaded 2026-03-09)",
        title: "Fallback-dated CBC",
        type: "test",
      },
      {
        id: "event-known",
        date: "2025-01-15",
        title: "Confirmed scan",
        type: "scan",
      },
    ];

    render(
      <TimelineVisualization
        events={events}
        exportable={false}
        showFilters={false}
      />,
    );

    const knownTitle = screen.getByText("Confirmed scan");
    const fallbackTitle = screen.getByText("Fallback-dated CBC");

    expect(
      knownTitle.compareDocumentPosition(fallbackTitle) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
