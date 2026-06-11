import { describe, expect, it } from "vitest";

import { parseDateInput } from "~/lib/clinical/date-utils";

describe("clinical date utilities", () => {
  it("parses support task date inputs with route-compatible semantics", () => {
    expect(parseDateInput("")).toBeUndefined();
    expect(parseDateInput("not-a-date")).toBeUndefined();

    expect(parseDateInput("2026-06-11")?.toISOString()).toBe(
      "2026-06-11T00:00:00.000Z",
    );
    expect(parseDateInput("2026-06-11T08:30:00.000Z")?.toISOString()).toBe(
      "2026-06-11T08:30:00.000Z",
    );
  });
});
