import { afterEach, describe, expect, it, vi } from "vitest";

import { countUpcomingEvents } from "~/lib/services/patient-dashboard/overview.server";

describe("patient dashboard overview metrics", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("excludes low-confidence upload fallback dates from upcoming clinical events", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-09T12:00:00.000Z"));

    const upcomingEvents = countUpcomingEvents([
      {
        eventDate: "2026-03-09",
        dateSource: "upload_date",
        dateConfidence: "low",
      },
      {
        eventDate: "2026-03-10",
        dateSource: "upload_date",
        dateConfidence: "low",
      },
      {
        eventDate: "2026-03-10",
        dateSource: "document_date",
        dateConfidence: "high",
      },
      {
        eventDate: "2026-03-08",
        dateSource: "document_date",
        dateConfidence: "high",
      },
    ]);

    expect(upcomingEvents).toBe(1);
  });
});
