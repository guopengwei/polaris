import { describe, expect, it } from "vitest";

import { safeParseJson, safeParseObject } from "~/lib/json";

describe("generic JSON helpers", () => {
  it("parses valid JSON and returns null for empty or invalid input", () => {
    expect(safeParseJson<{ count: number }>('{"count":2}')).toEqual({
      count: 2,
    });
    expect(safeParseJson<string>('"ok"')).toBe("ok");
    expect(safeParseJson(null)).toBeNull();
    expect(safeParseJson(undefined)).toBeNull();
    expect(safeParseJson("")).toBeNull();
    expect(safeParseJson("{")).toBeNull();
  });

  it("parses only object payloads with safeParseObject", () => {
    expect(safeParseObject('{"worker":"ai","attempt":1}')).toEqual({
      worker: "ai",
      attempt: 1,
    });
    expect(safeParseObject("[]")).toBeNull();
    expect(safeParseObject('"string"')).toBeNull();
    expect(safeParseObject("null")).toBeNull();
  });
});
