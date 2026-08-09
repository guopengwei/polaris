import { describe, expect, it } from "vitest";

import { parseLocaleAwareFiniteNumber } from "~/lib/clinical/number-parser";

describe("parseLocaleAwareFiniteNumber", () => {
  it("requires the whole input to be a finite number", () => {
    expect(parseLocaleAwareFiniteNumber("12.5", "en-US")).toBe(12.5);
    expect(parseLocaleAwareFiniteNumber("12mg", "en-US")).toBeNull();
    expect(parseLocaleAwareFiniteNumber("Infinity", "en-US")).toBeNull();
    expect(parseLocaleAwareFiniteNumber(Number.NaN, "en-US")).toBeNull();
  });

  it("parses locale-specific decimal and grouping separators", () => {
    expect(parseLocaleAwareFiniteNumber("1.234,5", "de-DE")).toBe(1234.5);
    expect(parseLocaleAwareFiniteNumber("1\u202f234,5", "fr-FR")).toBe(1234.5);
    expect(parseLocaleAwareFiniteNumber("12,34,567.5", "en-IN")).toBe(
      1234567.5,
    );
  });

  it("parses localized digits and separators", () => {
    expect(parseLocaleAwareFiniteNumber("١٬٢٣٤٫٥", "ar-EG")).toBe(1234.5);
  });

  it("rejects malformed or ambiguous grouping", () => {
    expect(parseLocaleAwareFiniteNumber("1,23", "en-US")).toBeNull();
    expect(parseLocaleAwareFiniteNumber("1.234.5", "de-DE")).toBeNull();
  });
});
