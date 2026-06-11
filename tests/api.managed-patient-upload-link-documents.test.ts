import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));
vi.mock("~/lib/services/managed-patient-upload-link.server", () => ({
  acceptManagedPatientUploadLinkAgreement: vi.fn(),
  markManagedPatientUploadLinkUsed: vi.fn(),
  resolveManagedPatientUploadLinkToken: vi.fn(),
  UPLOAD_LINK_AGREEMENT_VERSION: "patient-upload-link-v1",
}));
vi.mock("~/lib/services/document-storage.server", () => ({
  DocumentStorageError: class DocumentStorageError extends Error {
    constructor(
      message: string,
      public readonly statusCode = 400,
      public readonly metadata?: Record<string, unknown>,
    ) {
      super(message);
    }
  },
  uploadPatientDocument: vi.fn(),
}));

import { resolveRequestLanguage } from "~/lib/i18n/server";
import { uploadPatientDocument } from "~/lib/services/document-storage.server";
import {
  acceptManagedPatientUploadLinkAgreement,
  markManagedPatientUploadLinkUsed,
  resolveManagedPatientUploadLinkToken,
} from "~/lib/services/managed-patient-upload-link.server";
import { action } from "~/routes/api/managed-patient-upload-links.$token.documents";

describe("public managed patient upload documents API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      language: "en",
      source: "default",
    });
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1", role: "patient" },
      caregiverId: "caregiver-1",
      billingUserId: "caregiver-1",
      agreementAccepted: false,
      agreementVersion: null,
      agreementAcceptedAt: null,
      language: "es",
    } as never);
    vi.mocked(uploadPatientDocument).mockResolvedValue({
      documentId: "doc-1",
      warnings: [],
    } as never);
  });

  it("requires agreement before first upload", async () => {
    const formData = new FormData();
    formData.set(
      "file",
      new File(["%PDF-1.4\n"], "scan.pdf", {
        type: "application/pdf",
      }),
    );

    const result = await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/documents",
        { method: "POST", body: formData },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(400);
    expect(uploadPatientDocument).not.toHaveBeenCalled();
  });

  it("accepts agreement and uploads through caregiver billing", async () => {
    const formData = new FormData();
    formData.set("agreementAccepted", "true");
    formData.set("idempotencyKey", "public-link-upload-key-1");
    formData.set(
      "file",
      new File(["%PDF-1.4\n"], "scan.pdf", {
        type: "application/pdf",
      }),
    );

    await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/documents",
        {
          method: "POST",
          body: formData,
          headers: {
            "user-agent": "vitest",
            "cf-connecting-ip": "203.0.113.10",
          },
        },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(acceptManagedPatientUploadLinkAgreement).toHaveBeenCalledWith({
      linkId: "link-1",
      ipAddress: "203.0.113.10",
      userAgent: "vitest",
    });
    expect(uploadPatientDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "proxy-1",
        billingUserId: "caregiver-1",
        actorId: "caregiver-1",
        userRole: "caregiver_support",
        sourceType: "patient_upload_link",
        language: "es",
        uiLanguage: "en",
        idempotencyKey: "public-link-upload-key-1",
      }),
    );
    expect(markManagedPatientUploadLinkUsed).toHaveBeenCalledWith("link-1");
  });
});
