import { describe, expect, it } from "vitest";
import {
  createTodoSchema,
  localDateTimeToInstant,
} from "~/lib/validations/todo";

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

  it("uses the submitted offset to disambiguate repeated fall-back times", () => {
    expect(
      localDateTimeToInstant(
        "2027-11-07T01:30",
        420,
        "America/Los_Angeles",
      ).toISOString(),
    ).toBe("2027-11-07T08:30:00.000Z");
    expect(
      localDateTimeToInstant(
        "2027-11-07T01:30",
        480,
        "America/Los_Angeles",
      ).toISOString(),
    ).toBe("2027-11-07T09:30:00.000Z");
  });

  it("fails closed instead of normalizing invalid calendar dates", () => {
    const instant = localDateTimeToInstant("2027-02-31T12:00", 480);
    expect(Number.isFinite(instant.getTime())).toBe(false);
  });

  it("keeps the numeric-offset fallback for older clients", () => {
    expect(localDateTimeToInstant("2027-01-15T12:00", 480).toISOString()).toBe(
      "2027-01-15T20:00:00.000Z",
    );
  });

  it("fails closed when a client submits neither a time zone nor offset", () => {
    const instant = localDateTimeToInstant("2027-01-15T12:00", undefined);
    expect(Number.isFinite(instant.getTime())).toBe(false);
  });

  it("does not coerce an empty offset field to UTC", () => {
    const schema = createTodoSchema({
      validation: {
        todos: {
          titleRequired: "Title is required",
          titleMinLength: "Title is too short",
          titleMaxLength: "Title is too long",
          patientIdRequired: "Patient is required",
          dueDateFuture: "Due date must be a valid future time",
        },
      },
    } as never);
    const result = schema.safeParse({
      intent: "create",
      title: "Discuss care plan",
      patientId: "patient-1",
      dueDate: "2099-01-15T12:00",
      timezoneOffsetMinutes: "",
      timeZone: "",
      priority: "normal",
      category: "other",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ["dueDate"] })]),
    );
  });
});
