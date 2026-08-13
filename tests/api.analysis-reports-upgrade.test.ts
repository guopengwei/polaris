import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/analysis-report-upgrade-request.server", () => ({
  requestPersistedAnalysisReportUpgrade: vi.fn(),
}));

import { AnalysisReportUpgradeError } from "~/lib/analysis-report/upgrade-grants";
import { requestPersistedAnalysisReportUpgrade } from "~/lib/services/analysis-report-upgrade-request.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/analysis-reports.upgrade";

function request(fields: Record<string, string>) {
  const body = new URLSearchParams(fields);
  return new Request("https://polaris.test/api/analysis-reports/upgrade", {
    method: "POST",
    body,
  });
}

describe("analysis report upgrade route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "actor-1", role: "caregiver" },
    } as never);
  });

  it("schedules an authorized zero-credit upgrade without accepting actor input", async () => {
    vi.mocked(requestPersistedAnalysisReportUpgrade).mockResolvedValue({
      status: "scheduled",
      grantId: "grant-1",
      jobId: "job-1",
      paymentRecordId: "payment-1",
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
    });

    const result = (await action({
      request: request({ engine: "guideline", artifactId: "legacy-1" }),
      context: {
        cloudflare: { env: { ANALYSIS_REPORT_V2_GUIDELINE: "true" } },
      },
    } as never)) as {
      data: Record<string, unknown>;
      init?: { status?: number };
    };

    expect(result.init?.status).toBe(202);
    expect(result.data).toMatchObject({
      ok: true,
      paymentStatus: "free_upgrade",
      creditsCharged: 0,
      jobId: "job-1",
    });
    expect(requestPersistedAnalysisReportUpgrade).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: { id: "actor-1", role: "caregiver" },
        engine: "guideline",
        artifactId: "legacy-1",
      }),
    );
  });

  it("returns a typed dependency response while a guideline upgrades first", async () => {
    vi.mocked(requestPersistedAnalysisReportUpgrade).mockRejectedValue(
      new AnalysisReportUpgradeError(
        "report_dependency_upgrade_required",
        "dependency first",
        {
          dependencyEngine: "guideline",
          dependencyArtifactId: "guideline-legacy-1",
          dependencyJobId: "guideline-job-1",
          dependencyStatus: "scheduled",
        },
      ),
    );

    const result = (await action({
      request: request({
        engine: "second_opinion",
        artifactId: "legacy-second-1",
      }),
      context: {
        cloudflare: { env: { ANALYSIS_REPORT_V2_SECOND_OPINION: "true" } },
      },
    } as never)) as {
      data: Record<string, unknown>;
      init?: { status?: number };
    };

    expect(result.init?.status).toBe(409);
    expect(result.data).toMatchObject({
      ok: false,
      error: "report_dependency_upgrade_required",
      details: {
        dependencyEngine: "guideline",
        dependencyJobId: "guideline-job-1",
      },
    });
  });

  it("rejects unknown engines and missing artifact IDs", async () => {
    const result = (await action({
      request: request({ engine: "unknown", artifactId: "" }),
      context: { cloudflare: { env: {} } },
    } as never)) as {
      data: Record<string, unknown>;
      init?: { status?: number };
    };

    expect(result.init?.status).toBe(400);
    expect(result.data).toEqual({
      ok: false,
      error: "invalid_upgrade_request",
    });
    expect(requestPersistedAnalysisReportUpgrade).not.toHaveBeenCalled();
  });
});
