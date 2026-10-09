import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const submitMock = vi.fn();
const useFetcherMock = vi.fn();

vi.mock("react-router", () => ({
  useFetcher: (...args: unknown[]) => useFetcherMock(...args),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("~/lib/i18n/context", () => ({
  useI18n: () => ({ language: "en" }),
  useTranslations: () => ({
    common: {
      status: {
        loadingIndicator: "Loading",
      },
    },
    dashboard: {
      timeline: {
        dateUnknown: "Date unknown",
        uploadedDateDetailTemplate: "Uploaded {date}",
      },
      documents: {
        list: {
          table: {
            documentDate: "Date",
            documentDateMissing: "Set date",
            documentDateAwaitingExtraction: "To be extracted",
            documentDateTooltip: "Click to edit document date",
            documentDateUpdated: "Document date updated.",
          },
        },
      },
    },
  }),
}));

import { InlineDocumentDate } from "~/components/documents/inline-document-date";

describe("InlineDocumentDate", () => {
  beforeEach(() => {
    submitMock.mockReset();
    useFetcherMock.mockReturnValue({
      state: "idle",
      data: undefined,
      submit: submitMock,
    });
  });

  function renderInlineDocumentDate(
    props: Partial<ComponentProps<typeof InlineDocumentDate>> = {},
  ) {
    render(
      <InlineDocumentDate documentId="doc-1" documentDate={null} {...props} />,
    );
  }

  function getDateInput() {
    const input = document.querySelector("input[name='documentDate']");
    if (!(input instanceof HTMLInputElement)) {
      throw new Error("date input not found");
    }
    return input;
  }

  it("renders missing-date state", () => {
    renderInlineDocumentDate();

    expect(screen.getByText("Set date")).toBeDefined();
  });

  it("treats a missing date on a ready record as optional metadata", () => {
    renderInlineDocumentDate({ documentStatus: "ready" });
    const badge = screen.getByText("Set date").parentElement;
    expect(badge?.className).not.toContain("text-destructive");
    expect(badge?.className).toContain("text-muted-foreground");
  });

  it("keeps a missing date prominent when the record requires review", () => {
    renderInlineDocumentDate({ documentStatus: "manual_review" });
    expect(screen.getByText("Set date").parentElement?.className).toContain(
      "text-destructive",
    );
  });

  it.each(["pending", "processing"] as const)(
    "shows a non-interactive extraction placeholder for %s documents without a date",
    (documentStatus) => {
      renderInlineDocumentDate({ documentStatus });

      expect(screen.getByText("To be extracted")).toBeDefined();
      expect(screen.queryByText("Set date")).toBeNull();
      expect(screen.queryByRole("button", { name: /Date:/ })).toBeNull();
    },
  );

  it("shows the extraction placeholder in read-only mode", () => {
    renderInlineDocumentDate({
      documentStatus: "processing",
      editable: false,
    });

    expect(screen.getByText("To be extracted")).toBeDefined();
    expect(screen.queryByText("Set date")).toBeNull();
  });

  it.each(["ready", "manual_review", "failed", "archived"] as const)(
    "allows setting a missing date for %s documents",
    (documentStatus) => {
      renderInlineDocumentDate({ documentStatus });

      expect(
        screen.getByRole("button", { name: "Date: Set date" }),
      ).toBeDefined();
      expect(screen.queryByText("To be extracted")).toBeNull();
    },
  );

  it("replaces the placeholder with the extracted date when processing completes", () => {
    const { rerender } = render(
      <InlineDocumentDate
        documentId="doc-1"
        documentDate={null}
        documentStatus="processing"
      />,
    );

    expect(screen.getByText("To be extracted")).toBeDefined();
    rerender(
      <InlineDocumentDate
        documentId="doc-1"
        documentDate="2025-02-14"
        documentStatus="ready"
      />,
    );

    expect(screen.getByText("Feb 14, 2025")).toBeDefined();
    expect(screen.queryByText("To be extracted")).toBeNull();
  });

  it("preserves existing dates while processing", () => {
    renderInlineDocumentDate({
      documentDate: "2025-02-14",
      documentStatus: "processing",
    });

    expect(screen.getByText("Feb 14, 2025")).toBeDefined();
    expect(screen.queryByText("To be extracted")).toBeNull();
  });

  it("renders low-confidence upload fallback dates as unknown with upload detail", () => {
    renderInlineDocumentDate({
      documentDate: "2026-03-09",
      dateSource: "upload_date",
      dateConfidence: "low",
      dateNote: "No body date; using upload date.",
    });

    expect(screen.getByText("Date unknown")).toBeDefined();
    expect(screen.getByText("Uploaded 2026-03-09")).toBeDefined();
    expect(screen.queryByText("Mar 9, 2026")).toBeNull();
  });

  it("renders low-confidence upload fallback dates honestly in read-only mode", () => {
    renderInlineDocumentDate({
      documentDate: "2026-03-09",
      dateSource: "upload_date",
      dateConfidence: "low",
      editable: false,
    });

    expect(screen.getByText("Date unknown")).toBeDefined();
    expect(screen.getByText("Uploaded 2026-03-09")).toBeDefined();
    expect(screen.queryByText("Mar 9, 2026")).toBeNull();
  });

  it("submits selected date via PATCH on blur", async () => {
    const user = userEvent.setup();
    renderInlineDocumentDate();

    await user.click(screen.getByRole("button", { name: /Date:/ }));

    const input = getDateInput();
    fireEvent.change(input, { target: { value: "2025-02-14" } });
    fireEvent.blur(input);

    expect(submitMock).toHaveBeenCalledWith(
      { documentDate: "2025-02-14" },
      {
        method: "PATCH",
        action: "/api/documents/doc-1",
      },
    );
  });

  it("submits empty date to clear existing value", async () => {
    const user = userEvent.setup();
    renderInlineDocumentDate({ documentDate: "2025-02-14" });

    await user.click(screen.getByRole("button", { name: /Date:/ }));

    const input = getDateInput();
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);

    expect(submitMock).toHaveBeenCalledWith(
      { documentDate: "" },
      {
        method: "PATCH",
        action: "/api/documents/doc-1",
      },
    );
  });

  it("deduplicates enter + blur submission for the same edit", async () => {
    const user = userEvent.setup();
    renderInlineDocumentDate();

    await user.click(screen.getByRole("button", { name: /Date:/ }));

    const input = getDateInput();
    fireEvent.change(input, { target: { value: "2025-02-14" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);

    expect(submitMock).toHaveBeenCalledTimes(1);
    expect(submitMock).toHaveBeenCalledWith(
      { documentDate: "2025-02-14" },
      {
        method: "PATCH",
        action: "/api/documents/doc-1",
      },
    );
  });

  it("opens low-confidence upload fallback dates with the stored value for correction", async () => {
    const user = userEvent.setup();
    renderInlineDocumentDate({
      documentDate: "2026-03-09",
      dateSource: "upload_date",
      dateConfidence: "low",
    });

    await user.click(screen.getByRole("button", { name: /Date:/ }));

    const input = getDateInput();
    expect(input.value).toBe("2026-03-09");

    fireEvent.change(input, { target: { value: "2026-03-10" } });
    fireEvent.blur(input);

    expect(submitMock).toHaveBeenCalledWith(
      { documentDate: "2026-03-10" },
      {
        method: "PATCH",
        action: "/api/documents/doc-1",
      },
    );
  });

  it("submits the same stored date when provenance is not already manual high-confidence", async () => {
    const user = userEvent.setup();
    renderInlineDocumentDate({
      documentDate: "2026-03-09",
      dateSource: "upload_date",
      dateConfidence: "low",
    });

    await user.click(screen.getByRole("button", { name: /Date:/ }));

    const input = getDateInput();
    expect(input.value).toBe("2026-03-09");
    fireEvent.blur(input);

    expect(submitMock).toHaveBeenCalledWith(
      { documentDate: "2026-03-09" },
      {
        method: "PATCH",
        action: "/api/documents/doc-1",
      },
    );
  });

  it("does not submit the same stored date when provenance is already manual high-confidence", async () => {
    const user = userEvent.setup();
    renderInlineDocumentDate({
      documentDate: "2026-03-09",
      dateSource: "manual",
      dateConfidence: "high",
    });

    await user.click(screen.getByRole("button", { name: /Date:/ }));

    const input = getDateInput();
    expect(input.value).toBe("2026-03-09");
    fireEvent.blur(input);

    expect(submitMock).not.toHaveBeenCalled();
  });
});
