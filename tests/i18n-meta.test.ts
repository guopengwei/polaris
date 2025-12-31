import { describe, expect, it } from "vitest";

import { en } from "~/lib/i18n/locales/en";
import { es } from "~/lib/i18n/locales/es";
import { getMetaDictionary } from "~/lib/i18n/meta";

describe("getMetaDictionary", () => {
  it("falls back to English when the root dictionary is missing", () => {
    expect(getMetaDictionary([])).toBe(en);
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

  it("falls back to English when the root dictionary is invalid", () => {
    expect(
      getMetaDictionary([
        {
          id: "root",
          data: {
            dictionary: "not-a-dictionary",
          },
        },
      ]),
    ).toBe(en);
  });
});
