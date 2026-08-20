import { describe, expect, it } from "vitest";
import {
  extractImmutableTokens,
  preservesImmutableTokens,
} from "../scripts/i18n/translation-contracts";

describe("i18n translation contracts", () => {
  it("extracts names, identifiers, destinations, and evidence references", () => {
    const value =
      "Polaris links [guidance](https://example.org/path) to NCT12345678, EGFR p.V600E, PMID:12345, support@example.org, and [cite-7].";

    expect(extractImmutableTokens(value)).toEqual(
      expect.arrayContaining([
        "Polaris",
        "https://example.org/path",
        "NCT12345678",
        "EGFR",
        "p.V600E",
        "PMID:12345",
        "support@example.org",
        "[cite-7]",
      ]),
    );
  });

  it("accepts translated prose when immutable tokens are unchanged", () => {
    expect(
      preservesImmutableTokens(
        "Open Polaris at [this page](https://example.org) for NCT12345678.",
        "Abra Polaris en [esta pagina](https://example.org) para NCT12345678.",
      ),
    ).toBe(true);
  });

  it.each([
    ["Polaris", "Poláris"],
    ["https://example.org", "https://example.com"],
    ["support@example.org", "ayuda@example.org"],
    ["[source-1]", "[fuente-1]"],
    ["NCT12345678", "NCT87654321"],
    ["p.V600E", "p.V600K"],
  ])("rejects a changed immutable token: %s", (source, translated) => {
    expect(preservesImmutableTokens(source, translated)).toBe(false);
  });
});
