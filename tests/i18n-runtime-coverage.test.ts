import { describe, expect, it } from "vitest";
import { dictionaries } from "~/lib/i18n/dictionaries.sync.server";
import {
  auditLocaleCoverage,
  countCoverageIssues,
} from "../scripts/i18n/audit-locale-coverage";
import { verifyExactEnglishAllowlist } from "../scripts/i18n/update-reviewed-allowlist";

describe("runtime locale coverage", () => {
  it("counts every runtime failure category", () => {
    expect(
      countCoverageIssues({
        missing: ["missing"],
        unknown: ["lateMutation"],
        placeholderErrors: ["placeholder"],
        markupErrors: ["markup"],
        preservedIdentifierErrors: ["identifier"],
        exactEnglishLeakage: ["restoredEnglish"],
      }),
    ).toBe(6);
  });

  it("detects English restored by a post-export locale mutation", async () => {
    const original = dictionaries.es.common.actions.save;
    try {
      dictionaries.es.common.actions.save = dictionaries.en.common.actions.save;

      const audit = await auditLocaleCoverage("es");

      expect(audit.runtime.exactEnglishLeakage).toContain(
        "common.actions.save",
      );
      expect(audit.issueCount).toBeGreaterThan(0);
    } finally {
      dictionaries.es.common.actions.save = original;
    }
  });

  it("verifies exact-English allowlist entries idempotently", async () => {
    await expect(verifyExactEnglishAllowlist()).resolves.toBeUndefined();
    await expect(verifyExactEnglishAllowlist()).resolves.toBeUndefined();
  }, 20_000);
});
