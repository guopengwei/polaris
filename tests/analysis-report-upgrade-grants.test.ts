import { describe, expect, it } from "vitest";

import {
  type AnalysisReportUpgradeGrant,
  type AnalysisReportUpgradeStore,
  completeAnalysisReportUpgrade,
  requestAnalysisReportUpgrade,
} from "~/lib/analysis-report/upgrade-grants";

function createStore(): AnalysisReportUpgradeStore & {
  payments: number;
  grants: AnalysisReportUpgradeGrant[];
} {
  const grants: AnalysisReportUpgradeGrant[] = [];
  let payments = 0;
  const requireGrant = (id: string) => {
    const grant = grants.find((candidate) => candidate.id === id);
    if (!grant) throw new Error(`Missing test grant ${id}`);
    return grant;
  };

  return {
    grants,
    get payments() {
      return payments;
    },
    async getOrCreate(input) {
      const existing = grants.find(
        (grant) =>
          grant.engine === input.engine &&
          grant.legacyArtifactId === input.legacyArtifactId &&
          grant.targetPromptVersion === input.targetPromptVersion &&
          grant.targetSchemaVersion === input.targetSchemaVersion,
      );
      if (existing) return existing;
      const grant: AnalysisReportUpgradeGrant = {
        id: `grant-${grants.length + 1}`,
        ...input,
        status: "active",
        jobId: null,
        paymentRecordId: null,
        scheduleLeaseToken: null,
        lastError: null,
        consumedAt: null,
      };
      grants.push(grant);
      return grant;
    },
    async getById(id) {
      return grants.find((grant) => grant.id === id) ?? null;
    },
    async claimScheduling(id, token) {
      const grant = grants.find((candidate) => candidate.id === id);
      if (
        grant?.status !== "active" ||
        grant.jobId ||
        grant.scheduleLeaseToken
      ) {
        return false;
      }
      grant.scheduleLeaseToken = token;
      return true;
    },
    async ensureFreeUpgradePayment(id, metadata) {
      const grant = requireGrant(id);
      if (!grant.paymentRecordId) {
        payments += 1;
        grant.paymentRecordId = `payment-${id}`;
      }
      expect(metadata.paymentStatus).toBe("free_upgrade");
      expect(metadata.creditsCharged).toBe(0);
      return grant.paymentRecordId;
    },
    async attachJob(id, input) {
      const grant = requireGrant(id);
      grant.jobId = input.jobId;
      grant.paymentRecordId = input.paymentRecordId;
      grant.scheduleLeaseToken = null;
      grant.lastError = null;
      return grant;
    },
    async releaseFailedSchedule(id, input) {
      const grant = requireGrant(id);
      if (grant.scheduleLeaseToken === input.scheduleLeaseToken) {
        grant.jobId = null;
        grant.scheduleLeaseToken = null;
        grant.lastError = input.error;
      }
    },
    async consume(id, input) {
      const grant = requireGrant(id);
      if (grant.jobId !== input.jobId || grant.status !== "active") {
        return null;
      }
      grant.status = "consumed";
      grant.consumedAt = input.completedAt;
      return grant;
    },
  };
}

const baseRequest = {
  engine: "second_opinion" as const,
  legacyArtifactId: "legacy-report-1",
  patientId: "patient-1",
  actorId: "actor-1",
  authorized: true,
  sourceVersions: { promptVersion: 1, schemaVersion: 1 },
};

describe("analysis report upgrade grants", () => {
  it("schedules one zero-credit job and makes repeat requests idempotent", async () => {
    const store = createStore();
    let scheduled = 0;
    const schedule = async () => {
      scheduled += 1;
      return { jobId: "job-1" };
    };

    const first = await requestAnalysisReportUpgrade({
      ...baseRequest,
      store,
      ensureDependencies: async () => ({ ready: true }),
      schedule,
    });
    const repeated = await requestAnalysisReportUpgrade({
      ...baseRequest,
      store,
      ensureDependencies: async () => ({ ready: true }),
      schedule,
    });

    expect(first).toMatchObject({
      status: "scheduled",
      jobId: "job-1",
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
    });
    expect(repeated).toMatchObject({
      status: "active",
      jobId: "job-1",
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
    });
    expect(scheduled).toBe(1);
    expect(store.payments).toBe(1);
  });

  it("does not consume the grant until current-version generation succeeds", async () => {
    const store = createStore();
    const scheduled = await requestAnalysisReportUpgrade({
      ...baseRequest,
      store,
      ensureDependencies: async () => ({ ready: true }),
      schedule: async () => ({ jobId: "job-1" }),
    });

    await expect(
      completeAnalysisReportUpgrade({
        store,
        grantId: scheduled.grantId,
        jobId: "job-1",
        generatedVersions: { promptVersion: 1, schemaVersion: 1 },
        completedAt: "2026-08-12T12:00:00.000Z",
      }),
    ).rejects.toThrow(/current target version/i);
    expect(store.grants[0]?.status).toBe("active");

    const consumed = await completeAnalysisReportUpgrade({
      store,
      grantId: scheduled.grantId,
      jobId: "job-1",
      generatedVersions: { promptVersion: 2, schemaVersion: 2 },
      completedAt: "2026-08-12T12:00:00.000Z",
    });
    expect(consumed.status).toBe("consumed");
  });

  it("requires a current guideline dependency before second-opinion scheduling", async () => {
    const store = createStore();
    let scheduled = false;

    await expect(
      requestAnalysisReportUpgrade({
        ...baseRequest,
        store,
        ensureDependencies: async () => ({
          ready: false,
          dependencyEngine: "guideline",
          dependencyArtifactId: "legacy-guideline-1",
        }),
        schedule: async () => {
          scheduled = true;
          return { jobId: "job-1" };
        },
      }),
    ).rejects.toMatchObject({ code: "report_dependency_upgrade_required" });

    expect(scheduled).toBe(false);
    expect(store.payments).toBe(0);
  });

  it("keeps retries free when scheduling fails", async () => {
    const store = createStore();
    let attempts = 0;
    const schedule = async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("queue unavailable");
      return { jobId: "job-retry" };
    };

    await expect(
      requestAnalysisReportUpgrade({
        ...baseRequest,
        store,
        ensureDependencies: async () => ({ ready: true }),
        schedule,
      }),
    ).rejects.toThrow("queue unavailable");

    const retry = await requestAnalysisReportUpgrade({
      ...baseRequest,
      store,
      ensureDependencies: async () => ({ ready: true }),
      schedule,
    });

    expect(retry.jobId).toBe("job-retry");
    expect(store.payments).toBe(1);
  });

  it("rejects unauthorized, current, and future-version artifacts", async () => {
    const store = createStore();
    const schedule = async () => ({ jobId: "job-1" });
    const dependency = async () => ({ ready: true as const });

    await expect(
      requestAnalysisReportUpgrade({
        ...baseRequest,
        authorized: false,
        store,
        ensureDependencies: dependency,
        schedule,
      }),
    ).rejects.toMatchObject({ code: "forbidden" });
    await expect(
      requestAnalysisReportUpgrade({
        ...baseRequest,
        sourceVersions: { promptVersion: 2, schemaVersion: 2 },
        store,
        ensureDependencies: dependency,
        schedule,
      }),
    ).rejects.toMatchObject({ code: "report_upgrade_not_required" });
    await expect(
      requestAnalysisReportUpgrade({
        ...baseRequest,
        sourceVersions: { promptVersion: 3, schemaVersion: 3 },
        store,
        ensureDependencies: dependency,
        schedule,
      }),
    ).rejects.toMatchObject({ code: "unsupported_report_version" });
  });
});
