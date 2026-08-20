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

vi.mock("~/lib/database/db.server", () => ({
  db: {
    query: {
      documents: {
        findFirst: vi.fn(),
      },
    },
  },
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: vi.fn(),
}));

import { db } from "~/lib/database/db.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { updatePatientDocumentMetadata } from "~/lib/services/document-storage.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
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
      requestedLanguage: "en",
      effectiveLanguage: "en",
      language: "en",
      source: "default",
      fallbackReason: null,
    });
    vi.mocked(updatePatientDocumentMetadata).mockResolvedValue(
      undefined as never,
    );
    vi.mocked(db.query.documents.findFirst).mockResolvedValue(null as never);
    vi.mocked(resolveProxyContext).mockResolvedValue({
      proxyPatient: {
        id: "proxy-patient-1",
      },
      billingUserId: "caregiver-1",
    } as never);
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

  it("allows caregiver to patch metadata for an owned proxy patient document", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(db.query.documents.findFirst).mockResolvedValue({
      patientId: "proxy-patient-1",
    } as never);

    const request = new Request("https://polaris.test/api/documents/doc-1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentDate: "2025-02-20" }),
    });

    await action({
      request,
      params: { documentId: "doc-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(resolveProxyContext).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-patient-1",
    );
    expect(updatePatientDocumentMetadata).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "proxy-patient-1",
        actorId: "caregiver-1",
        documentId: "doc-1",
        documentDate: "2025-02-20",
      }),
    );
  });

  it("returns 403 when caregiver tries to patch unowned proxy document", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(db.query.documents.findFirst).mockResolvedValue({
      patientId: "proxy-patient-2",
    } as never);
    vi.mocked(resolveProxyContext).mockRejectedValue(
      new Response("Forbidden", { status: 403 }),
    );

    const request = new Request("https://polaris.test/api/documents/doc-1", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentDate: "2025-02-20" }),
    });

    const result = (await action({
      request,
      params: { documentId: "doc-1" },
      context: { cloudflare: { env: {} } },
    } as never)) as {
      init?: { status?: number };
      data: DocumentMutationResponse;
    };

    expect(result.init?.status).toBe(403);
    expect(result.data.status).toBe("error");
    expect(updatePatientDocumentMetadata).not.toHaveBeenCalled();
  });
});
