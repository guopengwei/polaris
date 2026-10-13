import { fireEvent, screen } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";
import { render } from "./utils/render";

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
    render(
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

    const primary = screen.getByTestId(
      "report-action-primary",
    ) as HTMLButtonElement;
    const downloadItem = screen.getByTestId(
      "report-action-download-item",
    ) as HTMLButtonElement;
    const emailItem = screen.getByTestId(
      "report-action-email-item",
    ) as HTMLButtonElement;
    const printItem = screen.getByTestId(
      "report-action-print-item",
    ) as HTMLButtonElement;

    expect(primary.disabled).toBe(false);
    expect(
      screen.getByTestId("report-action-primary-label").textContent,
    ).toContain(labels.downloadPdf);
    expect(downloadItem.disabled).toBe(false);
    expect(emailItem.disabled).toBe(false);
    expect(printItem.disabled).toBe(false);
  });

  it("disables download/email while PDF is generating", () => {
    render(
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

    const primary = screen.getByTestId(
      "report-action-primary",
    ) as HTMLButtonElement;
    const downloadItem = screen.getByTestId(
      "report-action-download-item",
    ) as HTMLButtonElement;
    const emailItem = screen.getByTestId(
      "report-action-email-item",
    ) as HTMLButtonElement;
    const printItem = screen.getByTestId(
      "report-action-print-item",
    ) as HTMLButtonElement;

    expect(primary.disabled).toBe(true);
    expect(
      screen.getByTestId("report-action-primary-label").textContent,
    ).toContain(labels.generatingPdf);
    expect(downloadItem.disabled).toBe(true);
    expect(emailItem.disabled).toBe(true);
    expect(printItem.disabled).toBe(false);
  });

  it("shows unavailable state and keeps print available on failure", () => {
    const onEmail = vi.fn();
    const onPrint = vi.fn();

    render(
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

    const primary = screen.getByTestId(
      "report-action-primary",
    ) as HTMLButtonElement;
    const emailItem = screen.getByTestId(
      "report-action-email-item",
    ) as HTMLButtonElement;
    const printItem = screen.getByTestId(
      "report-action-print-item",
    ) as HTMLButtonElement;

    fireEvent.click(printItem);

    expect(primary.disabled).toBe(true);
    expect(
      screen.getByTestId("report-action-primary-label").textContent,
    ).toContain(labels.pdfUnavailable);
    expect(emailItem.disabled).toBe(true);
    expect(onEmail).not.toHaveBeenCalled();
    expect(onPrint).toHaveBeenCalledTimes(1);
  });
});
