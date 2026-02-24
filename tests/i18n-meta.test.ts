import { describe, expect, it, vi } from "vitest";

import { es } from "~/lib/i18n/locales/es";
import { getMetaDictionary } from "~/lib/i18n/meta";

describe("getMetaDictionary", () => {
  it("falls back to an empty dictionary when the root dictionary is missing", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallback = getMetaDictionary([]);
    expect(fallback).toEqual({});
    warnSpy.mockRestore();
  });

  it("returns the root dictionary when present", () => {
    expect(
      getMetaDictionary([
        {
          id: "root",
          data: {
            dictionary: es,
          },
        },
      ]),
    ).toBe(es);
  });

  it("falls back to an empty dictionary when the root dictionary is invalid", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      getMetaDictionary([
        {
          id: "root",
          data: {
            dictionary: "not-a-dictionary",
          },
        },
      ]),
    ).toEqual({});
    warnSpy.mockRestore();
  });
});
