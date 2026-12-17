import { TrialRankingPublication } from "@workers/trial-matcher/ranking-publication";
import { expect, it } from "vitest";
import { clinicalTrialMatches, user } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { createTestContext } from "./utils/test-env";

it("keeps the provisional rows until the final publication owns the write", async () => {
  const context = await createTestContext({ seed: false });
  try {
    const patientId = "publication-patient";
    await context.db.insert(user).values({
      id: patientId,
      email: "fixture@example.test",
      name: "Fixture",
      role: "patient",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const publisher = new TrialRankingPublication(
      context.db,
      createLogger("fixture"),
    );
    const matchInput = {
      patientId,
      contextSummary: "synthetic",
      contextHash: "pinned",
      promptVersion: 1,
      schemaVersion: 1,
      resultSetId: "fixture-set",
    };
    const trial = {
      nct_id: "NCT00000001",
      title: "Synthetic study",
      status: "Recruiting",
      statusKey: "recruiting",
      location: "US",
      eligibility_criteria: "Exclusion Criteria:\n- HER2 positive",
      matchSignals: ["Biomarker: HER2"],
      fitScore: 60,
    };
    await publisher.publishProvisional(
      matchInput,
      [trial],
      new Map([[0, ["review"]]]),
    );
    const before = await context.db.select().from(clinicalTrialMatches);
    expect(before).toHaveLength(1);
    expect(before[0]?.matchedCriteria).toBe("[]");
    await publisher.run({
      matchInput,
      trials: [trial],
      assessments: {},
      pendingAssessments: [],
      preAssessmentReasons: { 0: ["review"] },
    });
    const deferred = await context.db.select().from(clinicalTrialMatches);
    expect(deferred).toMatchObject([
      { decision: "Not Assessed", matchedCriteria: "[]" },
    ]);
    const input = {
      matchInput,
      trials: [trial],
      assessments: {
        key: {
          decision: "Likely Eligible" as const,
          rationale: "synthetic fit",
          matched_criteria: [],
          missing_information: [],
        },
      },
      pendingAssessments: [{ index: 0, trialKey: "key" }],
      preAssessmentReasons: {},
    };
    await expect(
      publisher.run({
        ...input,
        beforePersist: async () => {
          throw new Error("lease lost");
        },
      }),
    ).rejects.toThrow("lease lost");
    expect(await context.db.select().from(clinicalTrialMatches)).toEqual(
      deferred,
    );
    expect(await publisher.run(input)).toBe(1);
    expect(await context.db.select().from(clinicalTrialMatches)).toMatchObject([
      {
        nctId: "NCT00000001",
        contextHash: "pinned",
        decision: "Likely Eligible",
      },
    ]);
  } finally {
    context.dispose();
  }
});
