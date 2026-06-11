import { describe, expect, it } from "vitest";

import { formatDateLabel, formatDateOnly, formatDateTime } from "~/lib/utils";

describe("date display utilities", () => {
  it("formats date labels like the assistant context helper", () => {
    const timestamp = Date.UTC(2026, 5, 11, 2, 3, 4);

    expect(formatDateLabel(null)).toBe("date unavailable");
    expect(formatDateLabel(undefined)).toBe("date unavailable");
    expect(formatDateLabel(new Date(timestamp))).toBe(
      "2026-06-11T02:03:04.000Z",
    );
    expect(formatDateLabel(timestamp)).toBe("2026-06-11T02:03:04.000Z");
    expect(formatDateLabel("2026-06-11T02:03:04.000Z")).toBe(
      "2026-06-11T02:03:04.000Z",
    );
    expect(formatDateLabel("not-a-date")).toBe("not-a-date");
  });

  it("keeps patient date-only normalization unchanged", () => {
    expect(formatDateOnly(null)).toBeNull();
    expect(formatDateOnly("")).toBeNull();
    expect(formatDateOnly("   ")).toBeNull();
    expect(formatDateOnly("2026-06-11T03:04:05Z")).toBe("2026-06-11");
    expect(formatDateOnly("June 11, 2026")).toBe("June 11, 2026");
  });

  it("formats notification date-times with invalid input fallback", () => {
    const value = "2026-06-11T02:03:00.000Z";
    const expected = new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));

    expect(formatDateTime(value, "en-US")).toBe(expected);
    expect(formatDateTime("not-a-date", "en-US")).toBe("not-a-date");
  });
});
