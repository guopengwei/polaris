import { render, screen } from "@testing-library/react";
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
});
