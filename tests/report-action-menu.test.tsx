import type React from "react";
import type { ReactTestRenderer } from "react-test-renderer";
import { act, create } from "react-test-renderer";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-menu">{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-trigger">{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dropdown-content">{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    ...props
  }: React.ComponentProps<"button"> & {
    onSelect?: (event: { preventDefault: () => void }) => void;
  }) => {
    const { onSelect, ...rest } = props;
    return (
      <button
        type="button"
        {...rest}
        onClick={() => {
          onSelect?.({ preventDefault() {} });
        }}
      >
        {children}
      </button>
    );
  },
}));

import { ReportActionMenu } from "~/components/reports/report-action-menu";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const labels = {
  downloadPdf: "Download PDF",
  emailReport: "Email report",
  printFallback: "Print",
  generatingPdf: "Generating PDF...",
  pdfUnavailable: "PDF unavailable",
  menuAriaLabel: "Report actions",
};

describe("ReportActionMenu", () => {
  it("shows download as the primary action when a PDF is ready", () => {
    let renderer!: ReactTestRenderer;

    act(() => {
      renderer = create(
        <ReportActionMenu
          downloadHref="/api/reports/guideline/abc/pdf"
          onEmail={vi.fn()}
          onPrint={vi.fn()}
          isPdfReady
          isPdfGenerating={false}
          isPdfFailed={false}
          labels={labels}
          forceMenuContentMount
        />,
      );
    });

    const primary = renderer.root.findByProps({
      "data-testid": "report-action-primary",
    });
    const downloadItem = renderer.root.findByProps({
      "data-testid": "report-action-download-item",
    });
    const emailItem = renderer.root.findByProps({
      "data-testid": "report-action-email-item",
    });
    const printItem = renderer.root.findByProps({
      "data-testid": "report-action-print-item",
    });

    expect(primary.props.disabled).toBe(false);
    expect(
      renderer.root
        .findByProps({ "data-testid": "report-action-primary-label" })
        .children.join(""),
    ).toContain(labels.downloadPdf);
    expect(downloadItem.props.disabled).toBe(false);
    expect(emailItem.props.disabled).toBe(false);
    expect(printItem.props.disabled).toBeUndefined();
  });

  it("disables download/email while PDF is generating", () => {
    let renderer!: ReactTestRenderer;

    act(() => {
      renderer = create(
        <ReportActionMenu
          downloadHref="/api/reports/guideline/abc/pdf"
          onEmail={vi.fn()}
          onPrint={vi.fn()}
          isPdfReady={false}
          isPdfGenerating
          isPdfFailed={false}
          labels={labels}
          forceMenuContentMount
        />,
      );
    });

    const primary = renderer.root.findByProps({
      "data-testid": "report-action-primary",
    });
    const downloadItem = renderer.root.findByProps({
      "data-testid": "report-action-download-item",
    });
    const emailItem = renderer.root.findByProps({
      "data-testid": "report-action-email-item",
    });
    const printItem = renderer.root.findByProps({
      "data-testid": "report-action-print-item",
    });

    expect(primary.props.disabled).toBe(true);
    expect(
      renderer.root
        .findByProps({ "data-testid": "report-action-primary-label" })
        .children.join(""),
    ).toContain(labels.generatingPdf);
    expect(downloadItem.props.disabled).toBe(true);
    expect(emailItem.props.disabled).toBe(true);
    expect(printItem.props.disabled).toBeUndefined();
  });

  it("shows unavailable state and keeps print available on failure", () => {
    const onEmail = vi.fn();
    const onPrint = vi.fn();

    let renderer!: ReactTestRenderer;

    act(() => {
      renderer = create(
        <ReportActionMenu
          downloadHref="/api/reports/guideline/abc/pdf"
          onEmail={onEmail}
          onPrint={onPrint}
          isPdfReady={false}
          isPdfGenerating={false}
          isPdfFailed
          labels={labels}
          forceMenuContentMount
        />,
      );
    });

    const primary = renderer.root.findByProps({
      "data-testid": "report-action-primary",
    });
    const emailItem = renderer.root.findByProps({
      "data-testid": "report-action-email-item",
    });
    const printItem = renderer.root.findByProps({
      "data-testid": "report-action-print-item",
    });

    act(() => {
      printItem.props.onSelect({ preventDefault() {} });
    });

    expect(primary.props.disabled).toBe(true);
    expect(
      renderer.root
        .findByProps({ "data-testid": "report-action-primary-label" })
        .children.join(""),
    ).toContain(labels.pdfUnavailable);
    expect(emailItem.props.disabled).toBe(true);
    expect(onEmail).not.toHaveBeenCalled();
    expect(onPrint).toHaveBeenCalledTimes(1);
  });
});
