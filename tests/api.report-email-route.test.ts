vi.mock("@workers/notifications/report-email-delivery", () => ({
  persistReportEmailDelivery: vi.fn(),
}));

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientCapability: vi.fn(),
}));

vi.mock("~/lib/services/report-pdf.server", () => ({
  buildAnalysisReportDistributionError: vi.fn(
    (record: { reportId: string }, error: string) => ({
      ok: false,
      error,
      code: error,
      artifactId: record.reportId,
      engine: "guideline",
      promptVersion: 1,
      schemaVersion: 1,
      targetPromptVersion: 2,
      targetSchemaVersion: 2,
      upgradeEligible: true,
    }),
  ),
  getAnalysisReportDistributionBlock: vi.fn(() => null),
  parseReportPdfType: vi.fn((value: string | null | undefined) =>
    typeof value === "string" ? value : null,
  ),
  resolveReportPdfRecord: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));

import { resolveRequestLanguage } from "~/lib/i18n/server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  getAnalysisReportDistributionBlock,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";
import {
  action,
  loader,
} from "~/routes/api/reports.$reportType.$reportId.email";

function createRequest(to: string) {
  return new Request(
    "https://polaris.test/api/reports/guideline/report-1/email",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ to }),
    },
  );
}

describe("report email route", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);

    vi.mocked(assertPatientCapability).mockResolvedValue(undefined as never);
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      language: "es",
      effectiveLanguage: "es",
      source: "header",
    } as never);

    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfKey: "reports/patient-1/guideline/report-1.pdf",
      state: "ready",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);
    vi.mocked(getAnalysisReportDistributionBlock).mockReturnValue(null);
  });

  it("rejects a professional email approved for a replaced report revision", async () => {
    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "patient-education",
      reportId: "education-1",
      patientId: "patient-1",
      pdfKey: "reports/patient-1/education-1.pdf",
      educationSourceRef: "published-replacement-source",
      state: "ready",
    } as never);
    const send = vi.fn();
    const result = (await action({
      request: new Request(
        "https://polaris.test/api/reports/patient-education/education-1/email",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: "reviewer@example.test",
            sourceRevision: "a".repeat(64),
          }),
        },
      ),
      params: { reportType: "patient-education", reportId: "education-1" },
      context: { cloudflare: { env: { NOTIFICATION_QUEUE: { send } } } },
    } as never)) as { init?: { status: number }; data: { error?: string } };
    expect(result.init?.status).toBe(409);
    expect(result.data.error).toBe("report_revision_changed");
    expect(send).not.toHaveBeenCalled();
  });

  it("returns 405 for GET requests", async () => {
    const result = loader({
      request: new Request(
        "https://polaris.test/api/reports/guideline/report-1/email",
        {
          method: "GET",
        },
      ),
      params: { reportType: "guideline", reportId: "report-1" },
      context: {},
    } as never) as {
      init?: { status?: number; headers?: HeadersInit };
      data: { ok: boolean; error: string };
    };

    expect(result.init?.status).toBe(405);
    expect(result.data).toEqual({
      ok: false,
      error: "method_not_allowed",
    });
  });

  it("validates recipient email format", async () => {
    const queue = {
      send: vi.fn(),
      sendBatch: vi.fn(),
    };

    const result = (await action({
      request: createRequest("not-an-email"),
      params: { reportType: "guideline", reportId: "report-1" },
      context: {
        cloudflare: {
          env: {
            NOTIFICATION_QUEUE: queue,
          },
        },
      },
    } as never)) as {
      init?: { status?: number };
      data: { ok: boolean; error: string };
    };

    expect(result.init?.status).toBe(400);
    expect(result.data.ok).toBe(false);
    expect(queue.send).not.toHaveBeenCalled();
  });

  it("enforces ownership checks", async () => {
    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-2",
      pdfKey: "reports/patient-2/guideline/report-1.pdf",
      state: "ready",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);

    vi.mocked(assertPatientCapability).mockRejectedValue(
      new Response("forbidden", { status: 403 }),
    );

    await expect(
      action({
        request: createRequest("doctor@example.com"),
        params: { reportType: "guideline", reportId: "report-1" },
        context: {
          cloudflare: {
            env: {
              NOTIFICATION_QUEUE: {
                send: vi.fn(),
                sendBatch: vi.fn(),
              },
            },
          },
        },
      } as never),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("enforces rate limiting to five sends per report per hour", async () => {
    const queue = {
      send: vi.fn().mockResolvedValue(undefined),
      sendBatch: vi.fn(),
    };

    vi.mocked(requireUser).mockResolvedValue({
      user: { id: `rate-user-${Date.now()}`, role: "patient" },
    } as never);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const result = (await action({
        request: createRequest("doctor@example.com"),
        params: { reportType: "guideline", reportId: "report-1" },
        context: {
          cloudflare: {
            env: {
              NOTIFICATION_QUEUE: queue,
            },
          },
        },
      } as never)) as {
        init?: { status?: number };
      };

      expect(result.init?.status).toBe(202);
    }

    await expect(
      action({
        request: createRequest("doctor@example.com"),
        params: { reportType: "guideline", reportId: "report-1" },
        context: {
          cloudflare: {
            env: {
              NOTIFICATION_QUEUE: queue,
            },
          },
        },
      } as never),
    ).rejects.toMatchObject({ status: 429 });
  });

  it("enqueues report_email payload when pdf is ready", async () => {
    const queue = {
      send: vi.fn().mockResolvedValue(undefined),
      sendBatch: vi.fn(),
    };

    const result = (await action({
      request: createRequest("doctor@example.com"),
      params: { reportType: "guideline", reportId: "report-1" },
      context: {
        cloudflare: {
          env: {
            NOTIFICATION_QUEUE: queue,
          },
        },
      },
    } as never)) as {
      init?: { status?: number };
      data: { ok: boolean };
    };

    expect(result.init?.status).toBe(202);
    expect(result.data.ok).toBe(true);
    expect(queue.send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "report_email",
        to: "doctor@example.com",
        language: "es",
        reportType: "guideline",
        reportId: "report-1",
        patientId: "patient-1",
        pdfR2Key: "reports/patient-1/guideline/report-1.pdf",
      }),
    );
  });

  it("does not email a legacy report that requires an upgrade", async () => {
    const queue = {
      send: vi.fn(),
      sendBatch: vi.fn(),
    };
    vi.mocked(getAnalysisReportDistributionBlock).mockReturnValue(
      "report_upgrade_required",
    );

    const result = (await action({
      request: createRequest("doctor@example.com"),
      params: { reportType: "guideline", reportId: "report-1" },
      context: {
        cloudflare: {
          env: {
            NOTIFICATION_QUEUE: queue,
          },
        },
      },
    } as never)) as {
      init?: { status?: number };
      data: { ok: boolean; error?: string };
    };

    expect(result.init?.status).toBe(409);
    expect(result.data).toMatchObject({
      ok: false,
      error: "report_upgrade_required",
      code: "report_upgrade_required",
      artifactId: "report-1",
    });
    expect(queue.send).not.toHaveBeenCalled();
  });
});
