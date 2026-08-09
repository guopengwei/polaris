import { describe, expect, it } from "vitest";
import { localDateTimeToInstant } from "~/lib/validations/todo";

describe("todo local due-date conversion", () => {
  it("uses the offset at the selected date instead of today's offset", () => {
    expect(
      localDateTimeToInstant(
        "2027-01-15T12:00",
        0,
        "America/Los_Angeles",
      ).toISOString(),
    ).toBe("2027-01-15T20:00:00.000Z");
    expect(
      localDateTimeToInstant(
        "2027-07-15T12:00",
        0,
        "America/Los_Angeles",
      ).toISOString(),
    ).toBe("2027-07-15T19:00:00.000Z");
  });

  it("fails closed for nonexistent wall times during the DST jump", () => {
    const instant = localDateTimeToInstant(
      "2027-03-14T02:30",
      0,
      "America/Los_Angeles",
    );
    expect(Number.isFinite(instant.getTime())).toBe(false);
  });

  it("keeps the numeric-offset fallback for non-JavaScript submissions", () => {
    expect(
      localDateTimeToInstant("2027-01-15T12:00", 480).toISOString(),
    ).toBe("2027-01-15T20:00:00.000Z");
  });
});
