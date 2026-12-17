import { randomUUID } from "node:crypto";
import { loadReportData } from "@workers/pdf/data-loaders";
import { createReportPdfQueueMessage } from "@workers/shared/queues";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  clinicalTrialMatches,
  deepResearchRequests,
  deepResearchTrials,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { serializeTrialRanking } from "~/lib/trial-ranking-evidence";

import { createTestContext } from "./utils/test-env";

describe("clinical trials service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getPatientTrialMatches: typeof import("~/lib/services/clinical-trials.server").getPatientTrialMatches;
  let getPublishedPatientTrialMatches: typeof import("~/lib/services/clinical-trials.server").getPublishedPatientTrialMatches;
  let getPatientTrialDetail: typeof import("~/lib/services/clinical-trials.server").getPatientTrialDetail;
  let computeTrialEligibilityStats: typeof import("~/lib/services/clinical-trials.server").computeTrialEligibilityStats;
  let buildTrialShareSummary: typeof import("~/lib/services/clinical-trials.server").buildTrialShareSummary;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/clinical-trials.server");
    getPatientTrialMatches = module.getPatientTrialMatches;
    getPublishedPatientTrialMatches = module.getPublishedPatientTrialMatches;
    getPatientTrialDetail = module.getPatientTrialDetail;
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

  it("uses dated, same-site evidence without exposing the saved policy", async () => {
    const patientId = await seedPatient();
    const sites = Array.from({ length: 6 }, (_, i) => ({
      city: `City ${i}`,
      country: i === 5 ? "Canada" : "United States",
      status: i === 5 ? "recruiting" : "not yet recruiting",
    }));
    const scoreBreakdown = serializeTrialRanking(
      [{ factor: "Location", score: 4, evidence_refs: [] }],
      sites,
      {
        strictLocation: true,
        searchTerms: {
          condition: "private-search-condition",
          location: "Canada",
          biomarkers: [],
          conditionKeywords: [],
          keywords: [],
          mutationKeywords: [],
          negativeKeywords: [],
          demographics: {},
        },
      },
    );
    for (const [i, registryUpdatedAt] of [
      new Date(),
      new Date("2000-01-01"),
      null,
    ].entries()) {
      const nctId = `NCT0000000${i}`;
      await context.db.insert(clinicalTrialMatches).values({
        id: randomUUID(),
        patientId,
        nctId,
        trialTitle: "Study",
        trialStatus: "Recruiting",
        location: "United States",
        registryUpdatedAt,
        scoreBreakdown,
        decision: "Not Assessed",
        rankingScore: 0,
        matchedAt: new Date(),
        createdAt: new Date(),
      });
      const trial = await getPatientTrialDetail(patientId, nctId);
      expect(trial?.recruitingCountries).toEqual(i === 0 ? ["Canada"] : []);
      expect(trial?.location).toContain(
        i === 0 ? "Canada [recruiting]" : "local recruitment unverified",
      );
      expect(trial?.scoreBreakdown).toMatchObject([
        { factor: "Location", score: 4 },
      ]);
      expect(JSON.stringify(trial)).not.toContain("private-search-condition");
    }
  });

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

  it.each(["尚未评估，请手动重试。", "Assessment deferred. Try again."])(
    "exposes retry from persisted state independently of wording: %s",
    async (rationale) => {
      const patientId = await seedPatient();
      await context.db.insert(clinicalTrialMatches).values({
        id: randomUUID(),
        patientId,
        nctId: "NCT00000037",
        trialTitle: "Deferred",
        decision: "Not Assessed",
        criteriaAssessments: "[]",
        rankingScore: 0,
        rationale,
        matchedAt: new Date(),
        createdAt: new Date(),
      });
      const detail = await getPatientTrialDetail(patientId, "NCT00000037");
      expect(detail?.needsAssessment).toBe(true);
    },
  );

  it("keeps old exclusion-only discovery hits out of deferred lists, details, shares and PDF content", async () => {
    const patientId = await seedPatient();
    const now = new Date();
    const resultSetId = randomUUID();
    const publication = {
      patientId,
      contextHash: "synthetic",
      promptVersion: 1,
      schemaVersion: 1,
      createdAt: now,
    };
    await context.db.insert(trialMatchingJobs).values({
      ...publication,
      id: resultSetId,
      requestedBy: patientId,
      status: "completed",
      matchCount: 1,
      completedAt: now,
      updatedAt: now,
    });
    const id = randomUUID();
    await context.db.insert(clinicalTrialMatches).values({
      ...publication,
      id,
      resultSetId,
      nctId: "NCT00000038",
      trialTitle: "Deferred synthetic trial",
      trialStatus: "Recruiting",
      decision: "Not Assessed",
      matchedCriteria: JSON.stringify(["Biomarker: HER2"]),
      rankingScore: 50,
      matchedAt: now,
    });
    const scope = { ...publication, resultSetId, matchCount: 1 };
    const trials = await getPublishedPatientTrialMatches(patientId, scope);
    expect(trials).toMatchObject([
      { id, matchedCriteria: [], needsAssessment: true },
    ]);
    expect(
      (await getPatientTrialDetail(patientId, "NCT00000038", scope))
        ?.matchedCriteria,
    ).toEqual([]);
    expect(buildTrialShareSummary({ trials, selectedIds: [id] })).not.toContain(
      "HER2",
    );
    const report = await loadReportData(
      { ...context.env, ANALYSIS_REPORT_V2_TRIAL_MATCHER: "false" },
      createReportPdfQueueMessage({
        patientId,
        reportType: "trial-search",
        reportId: resultSetId,
        language: "en",
      }),
    );
    expect(report.markdown).toContain("Deferred synthetic trial");
    expect(report.markdown).not.toContain("HER2");
  });

  it("preserves registry-authored criterion kinds from matcher persistence", async () => {
    const patientId = await seedPatient();
    const now = new Date();
    await context.db.insert(clinicalTrialMatches).values({
      id: "typed-criteria-trial",
      patientId,
      nctId: "NCT00000009",
      trialTitle: "Typed criteria trial",
      decision: "More Information Needed",
      rankingScore: 70,
      criteriaAssessments: JSON.stringify([
        {
          criterion: "EGFR mutation required",
          criterion_kind: "inclusion",
          result: "met",
          patient_evidence_refs: ["patient:1"],
          missing_information: [],
        },
        {
          criterion: "Active uncontrolled infection",
          criterion_kind: "exclusion",
          result: "unclear",
          patient_evidence_refs: [],
          missing_information: ["Confirm infection status"],
        },
      ]),
      matchedAt: now,
      createdAt: now,
    });

    const matches = await getPatientTrialMatches(patientId);
    expect(matches[0]?.criteriaAssessments).toEqual([
      expect.objectContaining({ criterionKind: "inclusion" }),
      expect.objectContaining({ criterionKind: "exclusion" }),
    ]);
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
        criteriaAssessments: [],
        scoreBreakdown: [],
        registryUpdatedAt: null,
        promptVersion: 2,
        schemaVersion: 2,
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
        criteriaAssessments: [],
        scoreBreakdown: [],
        registryUpdatedAt: null,
        promptVersion: 1,
        schemaVersion: 1,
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
    expect(summary).toContain("Heuristic relevance score 90/100");
    expect(summary).toContain("the score is not an eligibility probability");
    expect(summary).toContain(
      "A trial site and your clinician must confirm eligibility",
    );
  });

  it("resolves trial detail from direct match rows using case-insensitive NCT", async () => {
    const { db } = context;
    const patientId = await seedPatient();
    const now = new Date();

    await db.insert(clinicalTrialMatches).values({
      id: "trial-match-detail-1",
      patientId,
      nctId: "nct-direct-1",
      trialTitle: "Direct Match Trial",
      trialStatus: "Recruiting",
      location: "Boston, Massachusetts, United States",
      decision: "reviewing",
      rankingScore: 90,
      rationale: "Strong direct match.",
      matchedCriteria: JSON.stringify(["EGFR"]),
      missingInformation: JSON.stringify([]),
      contextHash: "ctx-detail",
      matchedAt: now,
      createdAt: now,
    });

    const detail = await getPatientTrialDetail(patientId, "NCT-DIRECT-1");
    expect(detail).not.toBeNull();
    expect(detail?.source).toBe("match");
    expect(detail?.title).toBe("Direct Match Trial");
  });

  it("isolates enhanced matches by snapshot and report versions", async () => {
    const { db } = context;
    const patientId = await seedPatient();
    const now = new Date();
    const base = {
      patientId,
      nctId: "NCT-SNAPSHOT",
      trialTitle: "Versioned Match",
      trialStatus: "Recruiting",
      decision: "More Information Needed",
      rankingScore: 70,
      matchedCriteria: JSON.stringify([]),
      missingInformation: JSON.stringify([]),
      promptVersion: 2,
      schemaVersion: 2,
      matchedAt: now,
      createdAt: now,
    };
    await db.insert(clinicalTrialMatches).values([
      {
        ...base,
        id: randomUUID(),
        contextHash: "snapshot-a",
        rationale: "Snapshot A rationale",
      },
      {
        ...base,
        id: randomUUID(),
        contextHash: "snapshot-b",
        rationale: "Snapshot B rationale",
      },
    ]);

    const matches = await getPatientTrialMatches(patientId, {
      contextHash: "snapshot-b",
      promptVersion: 2,
      schemaVersion: 2,
    });

    expect(matches).toHaveLength(1);
    expect(matches[0]?.rationale).toBe("Snapshot B rationale");
  });

  it("publishes exactly one completed result set while a rerun is staged", async () => {
    const { db } = context;
    const patientId = await seedPatient();
    const now = new Date();
    const base = {
      patientId,
      nctId: "NCT-PUBLICATION",
      trialTitle: "Publication-scoped trial",
      trialStatus: "Recruiting",
      decision: "More Information Needed",
      rankingScore: 70,
      matchedCriteria: JSON.stringify([]),
      missingInformation: JSON.stringify([]),
      promptVersion: 2,
      schemaVersion: 2,
      contextHash: "same-patient-snapshot",
      matchedAt: now,
      createdAt: now,
    };
    await db.insert(clinicalTrialMatches).values([
      {
        ...base,
        id: randomUUID(),
        resultSetId: "completed-job",
        rationale: "Published rationale",
      },
      {
        ...base,
        id: randomUUID(),
        resultSetId: "active-job",
        rationale: "Provisional rerun rationale",
      },
    ]);

    const published = await getPublishedPatientTrialMatches(patientId, {
      contextHash: base.contextHash,
      promptVersion: 2,
      schemaVersion: 2,
      resultSetId: "completed-job",
      matchCount: 1,
    });

    expect(published).toHaveLength(1);
    expect(published[0]?.rationale).toBe("Published rationale");
  });

  it("does not publish an unfinished result set as a Legacy Assessment", async () => {
    const patientId = await seedPatient();
    const now = new Date();
    const base = {
      patientId,
      trialStatus: "Recruiting",
      decision: "More Information Needed",
      rankingScore: 70,
      matchedCriteria: JSON.stringify([]),
      missingInformation: JSON.stringify([]),
      promptVersion: 3,
      schemaVersion: 2,
      contextHash: "current-snapshot",
      matchedAt: now,
      createdAt: now,
    };
    await context.db.insert(clinicalTrialMatches).values([
      {
        ...base,
        id: randomUUID(),
        nctId: "NCT-LEGACY",
        trialTitle: "Historical unscoped result",
        resultSetId: null,
        rationale: "Historical rationale",
      },
      {
        ...base,
        id: randomUUID(),
        nctId: "NCT-PROVISIONAL",
        trialTitle: "Unfinished result-set row",
        resultSetId: "running-job",
        rationale: "Provisional rationale",
      },
    ]);

    const published = await getPublishedPatientTrialMatches(patientId, null);

    expect(published.map((trial) => trial.nctId)).toEqual(["NCT-LEGACY"]);
    expect(
      await getPatientTrialDetail(patientId, "NCT-PROVISIONAL"),
    ).toBeNull();
    expect(
      await getPatientTrialDetail(patientId, "NCT-PROVISIONAL", {
        contextHash: "current-snapshot",
        promptVersion: 3,
        schemaVersion: 2,
        resultSetId: "running-job",
        matchCount: 0,
      }),
    ).toBeNull();
  });

  it("does not resurrect a legacy result after a completed empty run", async () => {
    const patientId = await seedPatient();

    const published = await getPublishedPatientTrialMatches(patientId, {
      contextHash: "empty-snapshot",
      promptVersion: 2,
      schemaVersion: 2,
      resultSetId: "completed-empty-job",
      matchCount: 0,
    });

    expect(published).toEqual([]);
  });

  it("falls back to deep-research trial detail when no direct match exists", async () => {
    const { db } = context;
    const patientId = await seedPatient();
    const now = new Date();

    await db.insert(deepResearchRequests).values({
      id: "research-detail-req-1",
      patientId,
      requestedBy: patientId,
      documentId: null,
      topic: "Deep search detail",
      status: "completed",
      priority: "standard",
      metadata: null,
      traceId: "trace-detail",
      error: null,
      createdAt: now,
      updatedAt: now,
      startedAt: now,
      completedAt: now,
    });

    await db.insert(deepResearchTrials).values({
      id: "research-detail-trial-1",
      requestId: "research-detail-req-1",
      nctId: "nct-research-9",
      title: "Research Detail Trial",
      phase: "II",
      status: "Recruiting",
      sponsor: "Research Labs",
      location: "Toronto, Ontario, Canada",
      rationale: "Promising for marker profile.",
      matchLevel: "high",
      createdAt: now,
      updatedAt: now,
    });

    const detail = await getPatientTrialDetail(patientId, "NCT-RESEARCH-9");
    expect(detail).not.toBeNull();
    expect(detail?.source).toBe("deep_research");
    expect(detail?.title).toBe("Research Detail Trial");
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
