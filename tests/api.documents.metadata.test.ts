import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));

vi.mock("~/lib/services/document-storage.server", () => {
  class MockDocumentStorageError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
      super(message);
      this.statusCode = statusCode;
      this.name = "DocumentStorageError";
    }
  }

  return {
    DocumentStorageError: MockDocumentStorageError,
    deletePatientDocument: vi.fn(),
    updatePatientDocumentMetadata: vi.fn(),
  };
});

import { resolveRequestLanguage } from "~/lib/i18n/server";
import { updatePatientDocumentMetadata } from "~/lib/services/document-storage.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/documents.$documentId";
import type { DocumentMutationResponse } from "~/types/documents";

describe("documents metadata API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      language: "en",
      source: "default",
    });
    vi.mocked(updatePatientDocumentMetadata).mockResolvedValue(
      undefined as never,
    );
  });

  it("forwards documentDate from PATCH payload", async () => {
    const request = new Request("https://polaris.test/api/documents/doc-1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentDate: "2025-02-14" }),
    });

    const result = await action({
      request,
      params: { documentId: "doc-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(updatePatientDocumentMetadata).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "patient-1",
        documentId: "doc-1",
        actorId: "patient-1",
        documentDate: "2025-02-14",
      }),
    );

    const payload = (result as { data: DocumentMutationResponse }).data;
    expect(payload.status).toBe("success");
  });

  it("forwards empty documentDate from form payload", async () => {
    const request = new Request("https://polaris.test/api/documents/doc-1", {
      method: "PATCH",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "documentDate=",
    });

    await action({
      request,
      params: { documentId: "doc-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(updatePatientDocumentMetadata).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "patient-1",
        documentId: "doc-1",
        actorId: "patient-1",
        documentDate: "",
      }),
    );
  });
});
