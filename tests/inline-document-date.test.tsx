import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
      documents: {
        list: {
          table: {
            documentDate: "Date",
            documentDateMissing: "Set date",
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

  function renderInlineDocumentDate(documentDate: string | null = null) {
    render(
      <InlineDocumentDate documentId="doc-1" documentDate={documentDate} />,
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
    renderInlineDocumentDate("2025-02-14");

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
});
