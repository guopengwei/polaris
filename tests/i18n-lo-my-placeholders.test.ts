import { describe, expect, it } from "vitest";
import { legalDocuments as loLegalDocuments } from "~/lib/i18n/legal-documents/lo";
import { legalDocuments as myLegalDocuments } from "~/lib/i18n/legal-documents/my";
import { lo } from "~/lib/i18n/locales/lo";
import { my } from "~/lib/i18n/locales/my";

function collectStrings(
  value: unknown,
  path: string,
  strings: Array<{ path: string; value: string }> = [],
) {
  if (typeof value === "string") {
    strings.push({ path, value });
    return strings;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      collectStrings(item, `${path}[${index}]`, strings);
    });
    return strings;
  }

  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      collectStrings(child, `${path}.${key}`, strings);
    }
  }

  return strings;
}

describe("Lao and Burmese translations", () => {
  it("do not ship locale marker placeholder strings", () => {
    const localizedContent = [
      ...collectStrings(lo, "lo"),
      ...collectStrings(my, "my"),
      ...collectStrings(loLegalDocuments, "loLegalDocuments"),
      ...collectStrings(myLegalDocuments, "myLegalDocuments"),
    ];

    const placeholders = localizedContent.filter(({ value }) =>
      /^\[(lo|my)\]\s/.test(value),
    );

    expect(placeholders).toEqual([]);
  });
});
