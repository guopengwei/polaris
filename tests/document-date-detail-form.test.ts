import { describe, expect, it } from "vitest";

import { getDocumentDateInputState } from "~/lib/documents/document-date-input";

describe("document detail date input state", () => {
  it("hides low-confidence upload fallback dates from the visible input and omits the field", () => {
    const state = getDocumentDateInputState({
      documentDate: "2026-03-09",
      documentDateSource: "upload_date",
      documentDateConfidence: "low",
      hasUserEditedDocumentDate: false,
    });

    expect(state).toEqual({
      value: "",
      name: undefined,
    });
  });

  it("submits a corrected low-confidence upload fallback date after user input", () => {
    const state = getDocumentDateInputState({
      documentDate: "2026-03-09",
      documentDateSource: "upload_date",
      documentDateConfidence: "low",
      currentValue: "2026-03-10",
      hasUserEditedDocumentDate: true,
    });

    expect(state).toEqual({
      value: "2026-03-10",
      name: "documentDate",
    });
  });

  it("keeps high-confidence document dates visible and submitted", () => {
    const state = getDocumentDateInputState({
      documentDate: "2026-03-09",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      hasUserEditedDocumentDate: false,
    });

    expect(state).toEqual({
      value: "2026-03-09",
      name: "documentDate",
    });
  });
});
