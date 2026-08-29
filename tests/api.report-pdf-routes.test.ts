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

vi.mock("@workers/shared/bindings", () => ({
  getR2Binding: vi.fn(),
}));

import { getR2Binding } from "@workers/shared/bindings";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  getAnalysisReportDistributionBlock,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";
import { loader } from "~/routes/api/reports.$reportType.$reportId.pdf";

function createR2Object(bytes: Uint8Array): R2ObjectBody {
  return {
    key: "reports/patient-1/guideline/report-1.pdf",
    size: bytes.byteLength,
    etag: '"etag"',
    httpEtag: '"etag"',
    checksums: {} as R2Checksums,
    range: undefined,
    uploaded: new Date(),
    httpMetadata: undefined,
    customMetadata: undefined,
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    }),
    text: async () => new TextDecoder().decode(bytes),
    json: async () => ({ ok: true }),
    arrayBuffer: async () => bytes.buffer.slice(0),
    readable: new ReadableStream({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    }),
  } as unknown as R2ObjectBody;
}

describe("report PDF download route", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);

    vi.mocked(assertPatientCapability).mockResolvedValue(undefined as never);
    vi.mocked(resolveReportPdfRecord).mockResolvedValue(null as never);
    vi.mocked(getAnalysisReportDistributionBlock).mockReturnValue(null);

    vi.mocked(getR2Binding).mockReturnValue({
      get: vi.fn(),
    } as never);
  });

  it("bubbles auth failures for unauthenticated access", async () => {
    vi.mocked(requireUser).mockRejectedValue(
      new Response("unauthorized", { status: 401 }),
    );

    await expect(
      loader({
        request: new Request(
          "https://polaris.test/api/reports/guideline/report-1/pdf",
        ),
        params: { reportType: "guideline", reportId: "report-1" },
        context: { cloudflare: { env: {} } },
      } as never),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("bubbles patient access failures", async () => {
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
      loader({
        request: new Request(
          "https://polaris.test/api/reports/guideline/report-1/pdf",
        ),
        params: { reportType: "guideline", reportId: "report-1" },
        context: { cloudflare: { env: {} } },
      } as never),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("returns 404 when the report record is missing", async () => {
    const response = await loader({
      request: new Request(
        "https://polaris.test/api/reports/guideline/missing/pdf",
      ),
      params: { reportType: "guideline", reportId: "missing" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(response.status).toBe(404);
  });

  it("returns 409 while pdf generation is still in progress", async () => {
    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfKey: null,
      state: "generating",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);

    const response = await loader({
      request: new Request(
        "https://polaris.test/api/reports/guideline/report-1/pdf",
      ),
      params: { reportType: "guideline", reportId: "report-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(response.status).toBe(409);
  });

  it("blocks legacy PDFs when the enhanced viewer requires an upgrade", async () => {
    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfKey: "reports/patient-1/guideline/report-1.pdf",
      state: "ready",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);
    vi.mocked(getAnalysisReportDistributionBlock).mockReturnValue(
      "report_upgrade_required",
    );

    const response = await loader({
      request: new Request(
        "https://polaris.test/api/reports/guideline/report-1/pdf",
      ),
      params: { reportType: "guideline", reportId: "report-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: "report_upgrade_required",
      code: "report_upgrade_required",
      artifactId: "report-1",
      upgradeEligible: true,
    });
    expect(getR2Binding).not.toHaveBeenCalled();
  });

  it("returns 410 when pdf generation failed", async () => {
    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfKey: "failed",
      state: "failed",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);

    const response = await loader({
      request: new Request(
        "https://polaris.test/api/reports/guideline/report-1/pdf",
      ),
      params: { reportType: "guideline", reportId: "report-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(response.status).toBe(410);
  });

  it("returns 404 when the referenced R2 object does not exist", async () => {
    const get = vi.fn().mockResolvedValue(null);

    vi.mocked(getR2Binding).mockReturnValue({ get } as never);

    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfKey: "reports/patient-1/guideline/report-1.pdf",
      state: "ready",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);

    const response = await loader({
      request: new Request(
        "https://polaris.test/api/reports/guideline/report-1/pdf",
      ),
      params: { reportType: "guideline", reportId: "report-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(response.status).toBe(404);
    expect(get).toHaveBeenCalledWith(
      "reports/patient-1/guideline/report-1.pdf",
    );
  });

  it("streams the pdf with attachment headers when ready", async () => {
    const bytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55]);
    const get = vi.fn().mockResolvedValue(createR2Object(bytes));

    vi.mocked(getR2Binding).mockReturnValue({ get } as never);

    vi.mocked(resolveReportPdfRecord).mockResolvedValue({
      reportType: "guideline",
      reportId: "report-1",
      patientId: "patient-1",
      pdfKey: "reports/patient-1/guideline/report-1.pdf",
      state: "ready",
      fileName: "guideline-analysis-report-1.pdf",
      updatedAt: "2026-02-28T00:00:00.000Z",
    } as never);

    const response = await loader({
      request: new Request(
        "https://polaris.test/api/reports/guideline/report-1/pdf",
      ),
      params: { reportType: "guideline", reportId: "report-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toBe(
      'attachment; filename="guideline-analysis-report-1.pdf"',
    );
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });
});
