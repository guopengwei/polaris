import { admitReadyCaseRefreshItems } from "@workers/case-refresh/orchestrator";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it } from "vitest";
import {
  caseRefreshDependencies,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  guidelineJobs,
  llmJobs,
  patientContextSnapshots,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import {
  readCaseRecommendationJob,
  resolvePatientGuidelineSelection,
} from "~/lib/services/guideline-selection.server";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  const now = new Date();
  await context.db.insert(user).values({
    id: "patient",
    name: "Fixture",
    email: "fixture@example.invalid",
    emailVerified: true,
    role: "patient",
    preferredLanguage: "en",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseSets).values({
    id: "release",
    gitSha: "fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0071",
    manifestDigest: "fixture",
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseContracts).values({
    id: "contract",
    releaseSetId: "release",
    reportFamily: "guideline_analysis",
    model: "fixture",
    promptVersion: 1,
    schemaVersion: 1,
    policyVersion: "fixture",
    requiresPdf: true,
    createdAt: now,
  });
  await context.db.insert(patientContextSnapshots).values({
    id: "snapshot",
    patientId: "patient",
    snapshotLevel: "patient",
    inputHash: "current",
    documentCount: 1,
    summary: "Fixture",
    generatedAt: now,
    lastAccessedAt: now,
    createdAt: now,
  });
  await context.db.insert(caseRefreshes).values({
    initializedRevision: 1,
    id: "refresh",
    patientId: "patient",
    trigger: "user_request",
    actorKind: "user",
    actorId: "patient",
    billingOwnerId: "patient",
    snapshotId: "snapshot",
    releaseSetId: "release",
    policyVersion: "fixture",
    status: "planned",
    idempotencyKey: "refresh",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(caseRefreshItems).values({
    id: "analysis",
    refreshId: "refresh",
    sequence: 1,
    workType: "guideline_analysis",
    status: "planned",
    admissionWeight: 2,
    createdAt: now,
    updatedAt: now,
  });
});
afterEach(() => {
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});
async function recommend(confidence: number | null, competing = false) {
  const now = new Date();
  await context.db.insert(guidelineJobs).values({
    id: "recommendation",
    patientId: "patient",
    type: "recommendation",
    contextHash: "current",
    language: "en",
    status: "completed",
    result: JSON.stringify({
      recommendations:
        confidence === null
          ? []
          : [
              {
                guidelineId: "Breast Cancer",
                confidence,
                rationale: "Record supports breast primary.",
              },
              ...(competing
                ? [
                    {
                      guidelineId: "Colon Cancer",
                      confidence: 0.9,
                      rationale: "Competing primary.",
                    },
                  ]
                : []),
            ],
    }),
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
}
it("dispatches the LLM's clear choice without requiring manual selection", async () => {
  await recommend(0.95);
  expect(
    await admitReadyCaseRefreshItems(context.env, "refresh"),
  ).toMatchObject({ admitted: 1 });
  const item = await context.db.query.caseRefreshItems.findFirst({
    where: eq(caseRefreshItems.id, "analysis"),
  });
  const job = await context.db.query.guidelineJobs.findFirst({
    where: eq(guidelineJobs.id, item?.canonicalJobId ?? ""),
  });
  expect(job?.guidelineId).toBe("Breast Cancer");
  expect(await context.db.select().from(clinicalReviewTasks)).toEqual([]);
});
it.each([
  [0.8, false],
  [0.95, true],
  [null, false],
] as const)(
  "requests manual review for uncertainty (%s, %s)",
  async (confidence, competing) => {
    await recommend(confidence, competing);
    await admitReadyCaseRefreshItems(context.env, "refresh");
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, "analysis"),
      }),
    ).toMatchObject({
      status: "review_required",
      terminalReason: "guideline_selection_required",
    });
    expect(await context.db.select().from(clinicalReviewTasks)).toHaveLength(1);
  },
);
it.each(["guideline_selection_required", null])(
  "resumes a selection review with item reason %s when the model becomes decisive",
  async (terminalReason) => {
    await recommend(0.7);
    await admitReadyCaseRefreshItems(context.env, "refresh");
    await context.db
      .update(caseRefreshItems)
      .set({ terminalReason })
      .where(eq(caseRefreshItems.id, "analysis"));
    await context.db
      .update(guidelineJobs)
      .set({
        result: JSON.stringify({
          recommendations: [
            {
              guidelineId: "Breast Cancer",
              confidence: 0.95,
              rationale: "Clear match",
            },
          ],
        }),
      })
      .where(eq(guidelineJobs.id, "recommendation"));
    expect(
      await admitReadyCaseRefreshItems(context.env, "refresh"),
    ).toMatchObject({ admitted: 1 });
    expect(
      (await context.db.select().from(clinicalReviewTasks))[0],
    ).toMatchObject({
      status: "resolved",
      resolutionCode: "guideline_selection_available",
    });
    expect(
      await admitReadyCaseRefreshItems(context.env, "refresh"),
    ).toMatchObject({ admitted: 0 });
  },
);

it("pins the same-snapshot recommendation to the exact prerequisite owner", async () => {
  await recommend(0.95);
  const now = new Date();
  const recommendation = await context.db.query.guidelineJobs.findFirst({
    where: eq(guidelineJobs.id, "recommendation"),
  });
  if (!recommendation) throw new Error("missing fixture");
  await context.db.insert(guidelineJobs).values({
    ...recommendation,
    id: "other-release-recommendation",
    status: "queued",
    createdAt: new Date(now.getTime() + 5000),
  });
  await context.db.insert(llmJobs).values({
    id: "pinned-job",
    worker: "guideline",
    jobType: "recommendation",
    patientId: "patient",
    status: "completed",
    refreshItemId: "recommendation-item",
    releaseSetId: "release",
    legacyTable: "guideline_jobs",
    legacyJobId: "recommendation",
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(caseRefreshItems).values({
    id: "recommendation-item",
    refreshId: "refresh",
    sequence: 2,
    workType: "guideline_recommendation",
    status: "completed",
    canonicalJobId: "pinned-job",
    admissionWeight: 1,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(caseRefreshDependencies).values({
    id: "pinned-edge",
    refreshId: "refresh",
    itemId: "analysis",
    prerequisiteItemId: "recommendation-item",
    createdAt: now,
  });
  const pin = await readCaseRecommendationJob(context.db, "analysis");
  expect(pin).toEqual({ mode: "pinned", jobId: "recommendation" });
  expect(
    await resolvePatientGuidelineSelection(
      context.db,
      "patient",
      "en",
      "current",
      pin,
    ),
  ).toMatchObject({
    state: "selected",
    guidelineId: "Breast Cancer",
    recommendationJobId: "recommendation",
  });
});
