import type { ReactTestRenderer } from "react-test-renderer";
import { act, create } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRevalidate = vi.fn();
let capturedOptions: {
  url: string | null;
  isEnabled: boolean;
  onData?: (payload: {
    signature?: string;
    state?: "ready" | "generating" | "failed" | "missing";
  }) => void;
} | null = null;

vi.mock("react-router", () => ({
  useRevalidator: () => ({ revalidate: mockRevalidate }),
}));

vi.mock("~/lib/hooks/use-targeted-polling", () => ({
  useTargetedPolling: vi.fn(
    (options: {
      url: string | null;
      isEnabled: boolean;
      onData?: (payload: {
        signature?: string;
        state?: "ready" | "generating" | "failed" | "missing";
      }) => void;
    }) => {
      capturedOptions = options;
      return null;
    },
  ),
}));

import { useReportPdfPolling } from "~/lib/hooks/use-report-pdf-polling";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function HookHost({
  reportType,
  reportId,
  reportStatus,
  pdfKey,
}: {
  reportType:
    | "guideline"
    | "second-opinion"
    | "deep-search"
    | "mtb"
    | "trial-search";
  reportId: string | null;
  reportStatus: string | null;
  pdfKey: string | null;
}) {
  useReportPdfPolling({
    reportType,
    reportId,
    reportStatus,
    pdfKey,
  });
  return null;
}

describe("useReportPdfPolling", () => {
  beforeEach(() => {
    mockRevalidate.mockReset();
    capturedOptions = null;
  });

  it("revalidates only when polling signature changes", () => {
    let renderer!: ReactTestRenderer;

    act(() => {
      renderer = create(
        <HookHost
          reportType="guideline"
          reportId="report-1"
          reportStatus="completed"
          pdfKey={null}
        />,
      );
    });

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

    act(() => {
      renderer.unmount();
    });
  });

  it("revalidates when first poll response is already ready", () => {
    act(() => {
      create(
        <HookHost
          reportType="second-opinion"
          reportId="report-2"
          reportStatus="completed"
          pdfKey={null}
        />,
      );
    });

    act(() => {
      capturedOptions?.onData?.({ signature: "ready-sig", state: "ready" });
    });

    expect(mockRevalidate).toHaveBeenCalledTimes(1);
  });

  it("disables polling when report does not need PDF refresh", () => {
    act(() => {
      create(
        <HookHost
          reportType="guideline"
          reportId="report-1"
          reportStatus="completed"
          pdfKey="reports/patient/guideline/report-1.pdf"
        />,
      );
    });

    expect(capturedOptions?.url).toBeNull();
    expect(capturedOptions?.isEnabled).toBe(false);
  });
});
