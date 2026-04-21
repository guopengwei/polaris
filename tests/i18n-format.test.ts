import { describe, expect, it } from "vitest";

import {
  formatCountTranslation,
  formatPluralTranslation,
} from "~/lib/i18n/format";

describe("i18n format helpers", () => {
  it("supports plural-rules-aware count translations when plural forms are provided", () => {
    const result = formatCountTranslation(
      {
        singular: "{count} item",
        pluralTemplate: "{count} items",
        one: "{count} ملف",
        two: "{count} ملفان",
        few: "{count} ملفات",
        many: "{count} ملفًا",
        other: "{count} ملف",
      },
      2,
      "ar",
    );

    expect(result).toBe("2 ملفان");
  });

  it("uses intl locale tags for plural category selection", () => {
    const result = formatPluralTranslation(
      {
        one: "{count} credit",
        other: "{count} credits",
      },
      0,
      "ar",
    );

    expect(result).toBe("0 credits");
  });
});
