import { beforeEach, describe, expect, it, vi } from "vitest";

const queue = {} as Queue;

vi.mock("@workers/shared/bindings", () => ({
  getQueueBinding: vi.fn(() => queue),
  getRuntimeEnv: vi.fn(),
}));

vi.mock("~/lib/services/patient-report-actions-read.server", () => ({
  reportPdfFingerprint: vi.fn(async () => "fingerprint"),
  reportPdfIssueId: vi.fn(() => "pdf:guideline:report-1"),
}));
vi.mock("~/lib/services/patient-report-recovery.server", () => ({
  retryReportPdf: vi.fn(async () => ({ state: "resuming" })),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/patient-access.server", () => ({
  assertPatientCapability: vi.fn(),
}));

vi.mock("~/lib/services/report-pdf.server", () => ({
  parseReportPdfType: vi.fn((value) => value),
  resolveReportPdfRecord: vi.fn(),
  getAnalysisReportDistributionBlock: vi.fn(() => null),
  buildAnalysisReportDistributionError: vi.fn(),
}));

import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { retryReportPdf } from "~/lib/services/patient-report-recovery.server";
import { resolveReportPdfRecord } from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/reports.$reportType.$reportId.pdf.retry";

describe("report PDF retry route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);
    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfKey: null,
      state: "generating",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-08-25T12:00:00.000Z",
      analysisEngine: "guideline",
      compatibility: "current",
      promptVersion: 2,
      schemaVersion: 2,
      upgradeEligible: false,
      manifestValid: true,
    });
  });

  it("re-enqueues an authorized stuck guideline PDF", async () => {
    const response = await action({
      request: new Request(
        "https://polaris.test/api/reports/guideline/report-1/pdf/retry",
        {
          method: "POST",
        },
      ),
      params: { reportType: "guideline", reportId: "report-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(response).toMatchObject({
      data: { ok: true, status: "queued" },
      init: { status: 202 },
    });
    expect(assertPatientCapability).toHaveBeenCalledWith(
      "patient-1",
      "patient-1",
      "analysis.recover",
    );
    expect(retryReportPdf).toHaveBeenCalledOnce();
  });

  it("does not enqueue before patient access is authorized", async () => {
    vi.mocked(assertPatientCapability).mockRejectedValueOnce(
      new Response(null, { status: 403 }),
    );

    await expect(
      action({
        request: new Request(
          "https://polaris.test/api/reports/guideline/report-1/pdf/retry",
          {
            method: "POST",
          },
        ),
        params: { reportType: "guideline", reportId: "report-1" },
        context: { cloudflare: { env: {} } },
      } as never),
    ).rejects.toMatchObject({ status: 403 });
    expect(retryReportPdf).not.toHaveBeenCalled();
  });
});
