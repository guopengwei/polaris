import { describe, expect, it } from "vitest";
import { loadLegalDocuments } from "../app/lib/i18n/legal-documents-loader";

describe("legal document review policy", () => {
  it.each([
    "es",
    "zh",
    "ar",
    "th",
    "lo",
    "my",
  ] as const)("serves the reviewed policy until the %s translation is approved", async (language) => {
    await expect(loadLegalDocuments(language)).resolves.toEqual(
      await loadLegalDocuments("en"),
    );
  });
});
