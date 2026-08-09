import { fireEvent, render, screen } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const refetchDocuments = vi.hoisted(() => vi.fn());

vi.mock("~/components/documents/document-upload-panel", () => ({
  DocumentUploadPanel: () => <div>Upload records</div>,
}));

vi.mock("~/components/ui/pull-to-refresh", () => ({
  PullToRefresh: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/lib/hooks/use-documents", () => ({
  useInfiniteDocumentsWithStatusSummary: () => ({
    data: [],
    isLoading: false,
    error: new Error("network error"),
    refetch: refetchDocuments,
    hasMore: false,
    loadMore: vi.fn(),
    isLoadingMore: false,
    statusSummary: undefined,
    isStatusSummaryLoading: false,
  }),
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    dashboard: {
      documents: {
        list: {
          error: {
            title: "Could not load records.",
            retryLabel: "Retry",
          },
        },
      },
    },
  }),
}));

import { DocumentsClient } from "~/components/documents/documents-client";

describe("DocumentsClient resilience", () => {
  beforeEach(() => {
    refetchDocuments.mockReset();
  });

  it("keeps the upload recovery path available when the document list fails", () => {
    render(<DocumentsClient patientId="patient-1" />);

    expect(screen.getByText("Upload records")).toBeTruthy();
    expect(screen.getByText("Could not load records.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetchDocuments).toHaveBeenCalledTimes(1);
  });
});
