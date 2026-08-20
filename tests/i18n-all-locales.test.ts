import { describe, expect, it } from "vitest";

import { KNOWN_LANGUAGE_CODES } from "~/lib/i18n/config";
import { auditLocaleCoverage } from "../scripts/i18n/audit-locale-coverage";

describe("all-locale translation integrity", () => {
  it("keeps every known locale complete without an availability gate", async () => {
    const audits = await Promise.all(
      KNOWN_LANGUAGE_CODES.filter((locale) => locale !== "en").map((locale) =>
        auditLocaleCoverage(locale),
      ),
    );
    for (const audit of audits) {
      expect(
        audit.issueCount,
        `${audit.language} has unresolved i18n defects`,
      ).toBe(0);
      expect(audit.ownedLeafCount).toBe(audit.sourceLeafCount);
    }
  });
});
