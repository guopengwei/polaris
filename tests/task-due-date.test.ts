import { parseWithZod } from "@conform-to/zod/v3";
import { describe, expect, it, vi } from "vitest";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import {
  formatTaskDueDateInput,
  parseTaskDueDate,
  readSupportTaskDueDatePatch,
} from "~/lib/task-due-date";
import { createTodoSchema } from "~/lib/validations/todo";

describe("task due instants", () => {
  it.each([
    ["2027-01-02T09:00", "Asia/Shanghai", "2027-01-02T01:00:00.000Z"],
    ["2027-01-02T19:00", "America/Los_Angeles", "2027-01-03T03:00:00.000Z"],
    ["2027-01-02T09:00", "Asia/Kathmandu", "2027-01-02T03:15:00.000Z"],
  ])("round trips %s in %s", (wall, zone, instant) => {
    expect(parseTaskDueDate(wall, zone)?.toISOString()).toBe(instant);
    expect(formatTaskDueDateInput(instant, zone)).toBe(wall);
  });

  it("requires a zone for wall time and rejects nonexistent, ambiguous and invalid times", () => {
    expect(
      parseTaskDueDate("2027-03-14T02:30", "America/Los_Angeles"),
    ).toBeNull();
    expect(
      parseTaskDueDate("2027-11-07T01:30", "America/Los_Angeles"),
    ).toBeNull();
    expect(
      parseTaskDueDate("2027-04-04T01:45", "Australia/Lord_Howe"),
    ).toBeNull();
    expect(parseTaskDueDate("2027-01-02T09:00")).toBeNull();
    expect(parseTaskDueDate("2027-01-02", "Asia/Shanghai")).toBeNull();
    expect(parseTaskDueDate("2027-02-29T09:00Z")).toBeNull();
    expect(parseTaskDueDate("2027-01-02T09:00", "not/a_zone")).toBeNull();
    expect(parseTaskDueDate("2027-11-07T01:30-07:00")?.toISOString()).toBe(
      "2027-11-07T08:30:00.000Z",
    );
  });

  it("validates future using the intended instant for the Conform form", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2027-01-03T02:30:00Z"));
      const form = new FormData();
      form.set("intent", "create");
      form.set("title", "Synthetic task title");
      form.set("patientId", "synthetic");
      form.set("dueDate", "2027-01-02T19:00");
      form.set("dueDateZone", "America/Los_Angeles");
      const schema = createTodoSchema(getMergedDictionary("en"));
      const result = parseWithZod(form, { schema });
      expect(result.status).toBe("success");
      if (result.status !== "success" || result.value.intent !== "create") {
        throw new Error("Expected a validated create");
      }
      expect(result.value.dueDate?.toISOString()).toBe(
        "2027-01-03T03:00:00.000Z",
      );
      form.set("dueDateZone", "Asia/Shanghai");
      expect(parseWithZod(form, { schema }).status).toBe("error");
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserves a due instant on an unrelated edit and gives clear a distinct intent", () => {
    const form = new FormData();
    form.set("title", "Updated title");
    expect(readSupportTaskDueDatePatch(form)).toEqual({
      ok: true,
      value: undefined,
    });
    form.set("dueDateAction", "set");
    form.set("dueDate", "2027-01-02T09:00");
    form.set("dueDateZone", "Asia/Shanghai");
    expect(
      readSupportTaskDueDatePatch(form, Date.parse("2027-01-01T00:00:00Z")),
    ).toEqual({ ok: true, value: new Date("2027-01-02T01:00:00Z") });
    form.set("dueDateAction", "clear");
    expect(readSupportTaskDueDatePatch(form)).toEqual({
      ok: true,
      value: null,
    });
  });
});
