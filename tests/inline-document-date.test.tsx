import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from "react-test-renderer";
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
    const state: { renderer: ReactTestRenderer | null } = { renderer: null };
    act(() => {
      state.renderer = create(
        <InlineDocumentDate documentId="doc-1" documentDate={documentDate} />,
      );
    });
    if (!state.renderer) {
      throw new Error("renderer not created");
    }
    return state.renderer;
  }

  it("renders missing-date state", () => {
    const renderer = renderInlineDocumentDate();

    const textNodes = renderer.root.findAll(
      (node: ReactTestInstance) =>
        node.type === "span" && node.children.includes("Set date"),
    );
    expect(textNodes.length).toBeGreaterThan(0);
  });

  it("submits selected date via PATCH on blur", () => {
    const renderer = renderInlineDocumentDate();

    const button = renderer.root.findByType("button");
    act(() => {
      button.props.onClick({
        preventDefault() {},
        stopPropagation() {},
      });
    });

    const input = renderer.root.findByType("input");
    act(() => {
      input.props.onChange({ target: { value: "2025-02-14" } });
    });

    act(() => {
      input.props.onBlur();
    });

    expect(submitMock).toHaveBeenCalledWith(
      { documentDate: "2025-02-14" },
      {
        method: "PATCH",
        action: "/api/documents/doc-1",
      },
    );
  });

  it("submits empty date to clear existing value", () => {
    const renderer = renderInlineDocumentDate("2025-02-14");

    const button = renderer.root.findByType("button");
    act(() => {
      button.props.onClick({
        preventDefault() {},
        stopPropagation() {},
      });
    });

    const input = renderer.root.findByType("input");
    act(() => {
      input.props.onChange({ target: { value: "" } });
    });

    act(() => {
      input.props.onBlur();
    });

    expect(submitMock).toHaveBeenCalledWith(
      { documentDate: "" },
      {
        method: "PATCH",
        action: "/api/documents/doc-1",
      },
    );
  });
});
