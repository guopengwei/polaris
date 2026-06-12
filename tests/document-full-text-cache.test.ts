import { describe, expect, it } from "vitest";

import {
  getCurrentDocumentFullText,
  shouldLoadDocumentText,
} from "~/lib/documents/document-full-text";

describe("document full-text cache helpers", () => {
  it("does not return cached full text for a different document", () => {
    expect(
      getCurrentDocumentFullText(
        {
          documentId: "document-a",
          markdown: "# Document A",
          extractedText: "Document A text",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        "document-b",
      ),
    ).toBeNull();
  });

  it("loads again when cached full text belongs to a previous document", () => {
    expect(
      shouldLoadDocumentText({
        tabValue: "full-text",
        fetcherState: "idle",
        payload: {
          documentId: "document-a",
          markdown: "# Document A",
          extractedText: null,
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        documentId: "document-b",
      }),
    ).toBe(true);
  });

  it("does not reload forever after a terminal missing-text payload", () => {
    expect(
      shouldLoadDocumentText({
        tabValue: "full-text",
        fetcherState: "idle",
        payload: { error: "document_not_found" },
        documentId: "document-a",
        lastRequestedDocumentId: "document-a",
      }),
    ).toBe(false);
  });

  it("retries a terminal missing-text payload when insight freshness changes", () => {
    expect(
      shouldLoadDocumentText({
        tabValue: "full-text",
        fetcherState: "idle",
        payload: { error: "document_not_found" },
        documentId: "document-a",
        insightUpdatedAt: "2026-01-01T00:00:00.000Z",
        lastRequestedDocumentId: "document-a",
        lastRequestedInsightUpdatedAt: null,
      }),
    ).toBe(true);
  });

  it("reloads current document text when the insight is newer than the payload", () => {
    expect(
      shouldLoadDocumentText({
        tabValue: "full-text",
        fetcherState: "idle",
        payload: {
          documentId: "document-a",
          markdown: "# Old",
          extractedText: null,
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        documentId: "document-a",
        insightUpdatedAt: "2026-01-02T00:00:00.000Z",
      }),
    ).toBe(true);
  });

  it("uses current markdown before extracted text", () => {
    expect(
      getCurrentDocumentFullText(
        {
          documentId: "document-a",
          markdown: "# Markdown",
          extractedText: "Plain text",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        "document-a",
      ),
    ).toBe("# Markdown");
  });
});
