import { expect, it } from "vitest";
import { dataCampaigns, patientProfiles, user } from "~/lib/database/schema";
import {
  refreshCampaignMatches,
  refreshNextCampaignMatchPage,
} from "~/lib/services/cohort-matcher.server";
import { createTestContext } from "./utils/test-env";

it("matches and resumes 160 patients within the D1 100-parameter limit", async () => {
  const ctx = await createTestContext({ seed: false, maxBoundParameters: 100 });
  try {
    const now = new Date();
    await ctx.db.insert(dataCampaigns).values({
      id: "review-campaign",
      title: "Test",
      description: "Test",
      campaignType: "academic",
      organizationName: "Test",
      rewardType: "gift_card",
      startDate: "2026-01-01",
      status: "active",
      eligibilityCriteria: "Test",
      cohortCriteria: JSON.stringify({ diagnoses: ["cancer"] }),
      createdAt: now,
      updatedAt: now,
    });
    for (let i = 0; i < 160; i++) {
      const id = `review-patient-${i}`;
      await ctx.db.insert(user).values({
        id,
        email: `${id}@example.com`,
        name: "Test",
        emailVerified: true,
        role: "patient",
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert(patientProfiles).values({
        patientId: id,
        primaryDiagnosis: "cancer",
        createdAt: now,
        updatedAt: now,
      });
    }
    await expect(
      refreshNextCampaignMatchPage({ db: ctx.db, now }),
    ).resolves.toMatchObject({ patientsEvaluated: 75, inserted: 75 });
    await expect(
      refreshNextCampaignMatchPage({ db: ctx.db, now }),
    ).resolves.toMatchObject({ patientsEvaluated: 75, inserted: 75 });
    await expect(
      refreshNextCampaignMatchPage({ db: ctx.db, now }),
    ).resolves.toMatchObject({ patientsEvaluated: 10, inserted: 10 });
    await expect(
      refreshCampaignMatches({ db: ctx.db, now }),
    ).resolves.toMatchObject({ patientsEvaluated: 160, inserted: 0 });
  } finally {
    ctx.dispose();
  }
});
