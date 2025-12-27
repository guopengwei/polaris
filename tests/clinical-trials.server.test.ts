import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  clinicalTrialMatches,
  deepResearchRequests,
  deepResearchTrials,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("clinical trials service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getPatientTrialMatches: typeof import("~/lib/services/clinical-trials.server").getPatientTrialMatches;
  let computeTrialEligibilityStats: typeof import("~/lib/services/clinical-trials.server").computeTrialEligibilityStats;
  let buildTrialShareSummary: typeof import("~/lib/services/clinical-trials.server").buildTrialShareSummary;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/clinical-trials.server");
    getPatientTrialMatches = module.getPatientTrialMatches;
    computeTrialEligibilityStats = module.computeTrialEligibilityStats;
    buildTrialShareSummary = module.buildTrialShareSummary;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(clinicalTrialMatches).run();
    await db.delete(deepResearchTrials).run();
    await db.delete(deepResearchRequests).run();
  });

  async function seedPatient() {
    const { db } = context;
    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Trial Patient",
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

  it("returns combined trial matches ordered by score", async () => {
    const { db } = context;
    const patientId = await seedPatient();
    const now = new Date();

    await db.insert(clinicalTrialMatches).values({
      id: "trial-match-1",
      patientId,
      nctId: "NCT0001",
      trialTitle: "High Priority Trial",
      trialStatus: "Recruiting",
      location: "City Hospital",
      decision: "reviewing",
      rankingScore: 88,
      rationale: "Matches EGFR and staging.",
      matchedCriteria: JSON.stringify(["EGFR", "Stage II"]),
      missingInformation: JSON.stringify(["ECOG score"]),
      contextHash: "ctx-1",
      matchedAt: now,
      createdAt: now,
    });

    await db.insert(deepResearchRequests).values({
      id: "research-req-1",
      patientId,
      requestedBy: patientId,
      documentId: null,
      topic: "Explore KRAS-focused trials",
      status: "completed",
      priority: "standard",
      metadata: null,
      traceId: "trace-1",
      error: null,
      createdAt: now,
      updatedAt: now,
      startedAt: now,
      completedAt: now,
    });

    await db.insert(deepResearchTrials).values({
      id: "research-trial-1",
      requestId: "research-req-1",
      nctId: "NCT0002",
      title: "KRAS Immunotherapy Study",
      phase: "II",
      status: "Recruiting",
      sponsor: "Research Labs",
      location: "Remote",
      rationale: "High match on KRAS mutation and age criteria.",
      matchLevel: "high",
      createdAt: now,
      updatedAt: now,
    });

    const trials = await getPatientTrialMatches(patientId);
    expect(trials).toHaveLength(2);
    expect(trials[0]?.title).toBe("KRAS Immunotherapy Study");
    expect(trials[0]?.source).toBe("deep_research");
    expect(trials[1]?.source).toBe("match");

    const stats = computeTrialEligibilityStats(trials);
    expect(stats.totalTrials).toBe(2);
    expect(stats.topScore).toBeGreaterThanOrEqual(stats.averageScore ?? 0);
    expect(stats.byDecision.reviewing).toBeGreaterThan(0);
  });

  it("builds a shareable summary for selected trials", async () => {
    const trials = [
      {
        id: "trial-1",
        nctId: "NCT0001",
        title: "Targeted Trial",
        status: "Recruiting",
        location: "City Hospital",
        decision: "reviewing",
        rankingScore: 90,
        rationale: "Matches KRAS.",
        matchedCriteria: ["KRAS", "Stage II"],
        missingInformation: ["ECOG"],
        needsAssessment: false,
        matchedAt: null,
        source: "match" as const,
        isRecruiting: true,
        originHint: null,
      },
      {
        id: "trial-2",
        nctId: "NCT0002",
        title: "Supportive Study",
        status: "Planning",
        location: "Remote",
        decision: "monitoring",
        rankingScore: 70,
        rationale: "Further lab results pending.",
        matchedCriteria: [],
        missingInformation: [],
        needsAssessment: false,
        matchedAt: null,
        source: "deep_research" as const,
        isRecruiting: false,
        originHint: "Deep research request",
      },
    ];

    const summary = buildTrialShareSummary({
      patientName: "Taylor",
      trials,
      selectedIds: ["trial-1", "trial-2"],
    });

    expect(summary).toContain("Clinical trial shortlist for Taylor");
    expect(summary).toContain("Targeted Trial");
    expect(summary).toContain("Supportive Study");
    expect(summary).toContain("Score 90/100");
  });

  it("throws when attempting to build a summary without selections", () => {
    expect(() =>
      buildTrialShareSummary({
        patientName: "Taylor",
        trials: [],
        selectedIds: [],
      }),
    ).toThrow("trial-selection-required");
  });
});
