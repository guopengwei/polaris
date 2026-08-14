import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

describe("database seed data", () => {
  it("stores the payout campaign start date in the text column as ISO date", () => {
    const seed = readFileSync("app/lib/database/seed.sql", "utf8");
    const payoutCampaign = seed.match(
      /'payout_test_campaign'[\s\S]*?\n\);/u,
    )?.[0];

    expect(payoutCampaign).toBeDefined();
    expect(payoutCampaign).toContain("'2025-11-25'");
    expect(payoutCampaign).not.toContain("1764030937000");
  });
});
