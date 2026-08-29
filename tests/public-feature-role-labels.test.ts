import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("public workflow role labels", () => {
  it("labels feature cards with localized audience and access metadata", () => {
    const source = readFileSync("app/routes/features.tsx", "utf8");

    expect(source).toContain("common.roles.patient");
    expect(source).toContain("common.roles.caregiver_support");
    expect(source).toContain("dashboard.caregiver.manageAccess");
    expect(source).toContain("audienceBadges");
  });

  it("labels priced workflows with the same audience and access model", () => {
    const source = readFileSync("app/routes/pricing.tsx", "utf8");

    expect(source).toContain("caregiverWithManage");
    expect(source).toContain("common.roles.patient");
    expect(source).toContain("item.badges.map");
  });
});
