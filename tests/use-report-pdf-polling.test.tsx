import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRevalidate = vi.fn();
const mockRetrySubmit = vi.fn();
let retryData: { ok?: boolean } | undefined;
let capturedOptions: {
  url: string | null;
  isEnabled: boolean;
  onData?: (payload: {
    signature?: string;
    state?: "ready" | "generating" | "failed" | "missing";
    updatedAt?: string | null;
  }) => void;
} | null = null;

vi.mock("react-router", () => ({
  useRevalidator: () => ({ revalidate: mockRevalidate }),
  useFetcher: () => ({
    state: "idle",
    submit: mockRetrySubmit,
    data: retryData,
  }),
}));

vi.mock("~/lib/hooks/use-targeted-polling", () => ({
  useTargetedPolling: vi.fn(
    (options: {
      url: string | null;
      isEnabled: boolean;
      onData?: (payload: {
        signature?: string;
        state?: "ready" | "generating" | "failed" | "missing";
        updatedAt?: string | null;
      }) => void;
    }) => {
      capturedOptions = options;
      return null;
    },
  ),
}));

import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";

describe("useReportPdfPolling", () => {
  beforeEach(() => {
    mockRevalidate.mockReset();
    mockRetrySubmit.mockReset();
    retryData = undefined;
    capturedOptions = null;
  });

  it("revalidates only when polling signature changes", () => {
    const { unmount } = renderHook(() =>
      useReportPdfPolling({
        reportType: "guideline",
        reportId: "report-1",
        reportStatus: "completed",
        pdfKey: null,
      }),
    );

    expect(capturedOptions?.url).toBe(
      "/api/poll/report-pdfs?reportType=guideline&reportId=report-1",
    );
    expect(capturedOptions?.isEnabled).toBe(true);

    act(() => {
      capturedOptions?.onData?.({ signature: "sig-1" });
    });
    expect(mockRevalidate).not.toHaveBeenCalled();

    act(() => {
      capturedOptions?.onData?.({ signature: "sig-1" });
    });
    expect(mockRevalidate).not.toHaveBeenCalled();

    act(() => {
      capturedOptions?.onData?.({ signature: "sig-2" });
    });
    expect(mockRevalidate).toHaveBeenCalledTimes(1);

    unmount();
  });

  it("revalidates when first poll response is already ready", () => {
    renderHook(() =>
      useReportPdfPolling({
        reportType: "second-opinion",
        reportId: "report-2",
        reportStatus: "completed",
        pdfKey: null,
      }),
    );

    act(() => {
      capturedOptions?.onData?.({ signature: "ready-sig", state: "ready" });
    });

    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });

  it("repairs a stale generating PDF instead of polling forever", () => {
    renderHook(() =>
      useReportPdfPolling({
        reportType: "guideline",
        reportId: "report-1",
        reportStatus: "completed",
        pdfKey: null,
      }),
    );

    act(() => {
      capturedOptions?.onData?.({
        signature: "stale-generating",
        state: "generating",
        updatedAt: "2026-08-25T12:00:00.000Z",
      });
    });
    act(() => {
      capturedOptions?.onData?.({
        signature: "stale-generating",
        state: "generating",
        updatedAt: "2026-08-25T12:00:00.000Z",
      });
    });

    expect(mockRetrySubmit).toHaveBeenCalledOnce();
    expect(mockRetrySubmit).toHaveBeenCalledWith(
      {},
      {
        action: "/api/reports/guideline/report-1/pdf/retry",
        method: "post",
      },
    );
  });

  it("disables polling when report does not need PDF refresh", () => {
    renderHook(() =>
      useReportPdfPolling({
        reportType: "guideline",
        reportId: "report-1",
        reportStatus: "completed",
        pdfKey: "reports/patient/guideline/report-1.pdf",
      }),
    );

    expect(capturedOptions?.url).toBeNull();
    expect(capturedOptions?.isEnabled).toBe(false);
  });

  it("stops claiming a PDF is generating when repair cannot be queued", () => {
    retryData = { ok: false };

    const { result } = renderHook(() =>
      useReportPdfPolling({
        reportType: "guideline",
        reportId: "report-1",
        reportStatus: "completed",
        pdfKey: null,
      }),
    );

    expect(result.current.pdfState).toBe("failed");
    expect(result.current.isPolling).toBe(false);
  });

  it("does not poll PDF state while analysis is still running", () => {
    renderHook(() =>
      useReportPdfPolling({
        reportType: "guideline",
        reportId: "report-1",
        reportStatus: "processing",
        pdfKey: null,
      }),
    );

    expect(capturedOptions?.url).toBeNull();
    expect(capturedOptions?.isEnabled).toBe(false);
  });
});
