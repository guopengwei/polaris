import { afterEach, describe, expect, it, vi } from "vitest";
import { en } from "../app/lib/i18n/locales/en";
import { createTodoSchema } from "../app/lib/validations/todo";

describe("todo due-date timezone validation", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("accepts a local time whose exact instant is in the future", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:30:00.000Z"));

    const result = createTodoSchema(en).safeParse({
      intent: "create",
      title: "Call the oncology clinic",
      patientId: "patient-1",
      dueDate: "2025-12-31T17:00",
      timezoneOffsetMinutes: 480,
      priority: "normal",
      category: "appointment",
    });

    expect(result.success).toBe(true);
    if (result.success && result.data.intent === "create") {
      expect(result.data.dueDate).toBe("2026-01-01T01:00:00.000Z");
    }
  });

  it("rejects a local time whose exact instant is already past", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:30:00.000Z"));

    const result = createTodoSchema(en).safeParse({
      intent: "create",
      title: "Call the oncology clinic",
      patientId: "patient-1",
      dueDate: "2026-01-01T14:15",
      timezoneOffsetMinutes: -840,
      priority: "normal",
      category: "appointment",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: ["dueDate"] }),
        ]),
      );
    }
  });
});
