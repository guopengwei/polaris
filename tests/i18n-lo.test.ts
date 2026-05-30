import { describe, expect, it } from "vitest";
import { lo } from "../app/lib/i18n/locales/lo";

describe("Lao Translation Dictionary", () => {
  it("should export a valid translation object", () => {
    expect(lo).toBeDefined();
    expect(lo.languageName).toBe("ລາວ");
    expect(lo.common).toBeDefined();
  });

  it("should have expected top-level keys", () => {
    const keys = Object.keys(lo);
    expect(keys).toContain("common");
    expect(keys).toContain("auth");
    expect(keys).toContain("landing");
  });
});
