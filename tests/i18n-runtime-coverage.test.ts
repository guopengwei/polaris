import { describe, expect, it } from "vitest";
import { countCoverageIssues } from "../scripts/i18n/audit-locale-coverage";

describe("runtime locale coverage", () => {
  it("counts every runtime failure category", () => {
    expect(
      countCoverageIssues({
        missing: ["missing"],
        unknown: ["lateMutation"],
        placeholderErrors: ["placeholder"],
        markupErrors: ["markup"],
        exactEnglishLeakage: ["restoredEnglish"],
      }),
    ).toBe(5);
  });
});
