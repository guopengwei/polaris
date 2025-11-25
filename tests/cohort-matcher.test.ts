import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test } from "vitest";

import { campaignMatches, patientProfiles } from "~/lib/database/schema";
import { refreshCampaignMatches } from "~/lib/services/cohort-matcher.server";

import { createTestContext } from "./utils/test-env";

type TestContext = Awaited<ReturnType<typeof createTestContext>>;

describe("refreshCampaignMatches", () => {
  let ctx: TestContext | null = null;

  afterEach(() => {
    ctx?.dispose();
    ctx = null;
  });

  test("creates matches for eligible patients based on cohort filters", async () => {
    ctx = await createTestContext();
    await ctx.db.delete(campaignMatches).run();

    const result = await refreshCampaignMatches({
      db: ctx.db,
      now: new Date("2024-02-01T00:00:00Z"),
    });

    expect(result.matchesComputed).toBe(2);
    expect(result.inserted).toBe(2);

    const matches = await ctx.db.select().from(campaignMatches);
    expect(matches).toHaveLength(2);
    expect(
      matches.every((match) => match.eligibilityStatus === "matched"),
    ).toBe(true);
  });

  test("removes matches when patients fall outside cohort criteria", async () => {
    ctx = await createTestContext();
    await ctx.db.delete(campaignMatches).run();

    await ctx.db
      .update(patientProfiles)
      .set({ diagnosisStage: "IV" })
      .where(eq(patientProfiles.patientId, "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ"));

    await refreshCampaignMatches({
      db: ctx.db,
      now: new Date("2024-02-01T00:00:00Z"),
    });

    const matches = await ctx.db.select().from(campaignMatches);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.campaignId).toBe("campaign_002");
  });
});
