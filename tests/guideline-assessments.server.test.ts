import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { guidelineAssessments, user } from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("guideline assessments service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getGuidelineAssessments: typeof import("~/lib/services/guideline-assessments.server").getGuidelineAssessments;
  let computeGuidelineStats: typeof import("~/lib/services/guideline-assessments.server").computeGuidelineStats;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/guideline-assessments.server");
    getGuidelineAssessments = module.getGuidelineAssessments;
    computeGuidelineStats = module.computeGuidelineStats;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(guidelineAssessments).run();
  });

  async function seedPatient() {
    const { db } = context;
    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Guideline Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    return patientId;
  }

  it("normalises guideline assessments and parses structured fields", async () => {
    const { db } = context;
    const patientId = await seedPatient();
    const now = new Date();

    await db.insert(guidelineAssessments).values({
      id: "guideline-1",
      patientId,
      guidelineName: "NCCN Breast Cancer",
      complianceScore: 82,
      overallAssessment: "partially_compliant",
      summary: "Adjuvant therapy in progress.",
      recommendations: JSON.stringify([
        "Confirm HER2 status documentation",
        "Book follow-up imaging",
      ]),
      gaps: "Genetic counseling referral",
      education: "Discuss neuropathy management;Review fatigue coping",
      contextHash: "ctx-guideline",
      analyzedAt: now,
      createdAt: now,
    });

    const assessments = await getGuidelineAssessments(patientId);
    expect(assessments).toHaveLength(1);
    const assessment = assessments.at(0);
    expect(assessment).toBeDefined();
    if (!assessment) return;
    expect(assessment.guidelineName).toBe("NCCN Breast Cancer");
    expect(assessment.recommendations).toContain(
      "Confirm HER2 status documentation",
    );
    expect(assessment.gaps).toContain("Genetic counseling referral");
    expect(assessment.education).toContain("Discuss neuropathy management");
  });

  it("computes aggregated guideline stats", async () => {
    const stats = computeGuidelineStats([
      {
        id: "1",
        guidelineName: "Guideline A",
        complianceScore: 90,
        overallAssessment: "compliant",
        summary: null,
        recommendations: [],
        gaps: [],
        education: [],
        analyzedAt: new Date().toISOString(),
        contextHash: "ctx-1",
      },
      {
        id: "2",
        guidelineName: "Guideline B",
        complianceScore: 70,
        overallAssessment: "partially_compliant",
        summary: null,
        recommendations: [],
        gaps: [],
        education: [],
        analyzedAt: new Date().toISOString(),
        contextHash: "ctx-2",
      },
      {
        id: "3",
        guidelineName: "Guideline C",
        complianceScore: null,
        overallAssessment: "needs_attention",
        summary: null,
        recommendations: [],
        gaps: [],
        education: [],
        analyzedAt: new Date().toISOString(),
        contextHash: "ctx-3",
      },
    ]);

    expect(stats.total).toBe(3);
    expect(stats.averageScore).toBe(80);
    expect(stats.compliantCount).toBe(1);
    expect(stats.partialCount).toBe(1);
    expect(stats.needsAttentionCount).toBe(1);
  });
});
