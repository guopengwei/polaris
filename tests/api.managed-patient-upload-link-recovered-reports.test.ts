import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));
vi.mock("~/lib/services/managed-patient-upload-link.server", () => {
  class ManagedPatientPublicUploadRequestError extends Error {
    constructor(
      message: string,
      public readonly statusCode: 400 | 413,
    ) {
      super(message);
    }
  }
  return {
    claimManagedPatientUploadLinkSubmission: vi.fn(),
    completeManagedPatientUploadLinkSubmission: vi.fn(),
    failManagedPatientUploadLinkSubmission: vi.fn(),
    MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES: 20 * 1024 * 1024,
    ManagedPatientPublicUploadRequestError,
    parseManagedPatientPublicUploadFormData: vi.fn((request: Request) =>
      request.formData(),
    ),
    resolveManagedPatientUploadLinkToken: vi.fn(),
    UPLOAD_LINK_AGREEMENT_VERSION: "patient-upload-link-v1",
  };
});
vi.mock("~/lib/services/document-recovery.server", () => ({
  DocumentRecoveryUploadError: class DocumentRecoveryUploadError extends Error {
    constructor(
      message: string,
      public readonly statusCode = 400,
      public readonly metadata?: Record<string, unknown>,
    ) {
      super(message);
    }
  },
  uploadRecoveredReport: vi.fn(),
}));

import { resolveRequestLanguage } from "~/lib/i18n/server";
import { uploadRecoveredReport } from "~/lib/services/document-recovery.server";
import {
  claimManagedPatientUploadLinkSubmission,
  completeManagedPatientUploadLinkSubmission,
  failManagedPatientUploadLinkSubmission,
  parseManagedPatientPublicUploadFormData,
  resolveManagedPatientUploadLinkToken,
} from "~/lib/services/managed-patient-upload-link.server";
import { action } from "~/routes/api/managed-patient-upload-links.$token.recovered-reports";

describe("public managed patient upload recovered reports API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      requestedLanguage: "en",
      effectiveLanguage: "en",
      language: "en",
      source: "default",
      fallbackReason: null,
    });
    vi.mocked(resolveManagedPatientUploadLinkToken).mockResolvedValue({
      id: "link-1",
      patient: { id: "proxy-1", role: "patient" },
      caregiverId: "caregiver-1",
      caregiverName: "Caregiver",
      billingUserId: "caregiver-1",
      expiresAt: new Date(Date.now() + 60_000),
      remainingUses: 1,
      remainingBytes: 20 * 1024 * 1024,
      language: "es",
    } as never);
    vi.mocked(claimManagedPatientUploadLinkSubmission).mockResolvedValue({
      id: "submission-1",
      linkId: "link-1",
      byteCount: 2,
    });
    vi.mocked(completeManagedPatientUploadLinkSubmission).mockResolvedValue();
    vi.mocked(failManagedPatientUploadLinkSubmission).mockResolvedValue();
    vi.mocked(uploadRecoveredReport).mockResolvedValue({
      documentId: "doc-1",
      batchId: "batch-1",
      warnings: [],
    } as never);
  });

  it("requires agreement for every recovered report submission", async () => {
    const formData = new FormData();
    formData.append("pages", uploadFile("a", "page-1.jpg", "image/jpeg"));
    formData.append("pages", uploadFile("b", "page-2.jpg", "image/jpeg"));
    vi.mocked(parseManagedPatientPublicUploadFormData).mockResolvedValue(
      formData,
    );

    const result = await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/recovered-reports",
        { method: "POST" },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(400);
    expect(claimManagedPatientUploadLinkSubmission).not.toHaveBeenCalled();
    expect(uploadRecoveredReport).not.toHaveBeenCalled();
  });

  it("claims quota and separates anonymous provenance from caregiver billing", async () => {
    const formData = new FormData();
    formData.set("agreementAccepted", "true");
    formData.append("pages", uploadFile("a", "page-1.jpg", "image/jpeg"));
    formData.append("pages", uploadFile("b", "page-2.jpg", "image/jpeg"));
    vi.mocked(parseManagedPatientPublicUploadFormData).mockResolvedValue(
      formData,
    );

    const result = await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/recovered-reports",
        {
          method: "POST",
          headers: {
            "user-agent": "vitest",
            "cf-connecting-ip": "203.0.113.10",
          },
        },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { data: unknown }).data).toMatchObject({
      submissionReference: expect.any(String),
      submittedAt: expect.any(String),
    });
    expect(
      (result as { data: Record<string, unknown> }).data,
    ).not.toHaveProperty("documentId");
    expect(
      (result as { data: Record<string, unknown> }).data,
    ).not.toHaveProperty("batchId");
    expect(claimManagedPatientUploadLinkSubmission).toHaveBeenCalledWith({
      linkId: "link-1",
      patientId: "proxy-1",
      billingUserId: "caregiver-1",
      byteCount: 2,
      ipAddress: "203.0.113.10",
      userAgent: "vitest",
      acceptedAt: expect.any(Date),
    });
    expect(uploadRecoveredReport).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "proxy-1",
        billingUserId: "caregiver-1",
        actorId: null,
        userRole: "caregiver_support",
        sourceType: "patient_upload_link",
        language: "es",
        uiLanguage: "en",
        pages: expect.any(Array),
        sourceMetadata: expect.objectContaining({
          uploadLinkId: "link-1",
          uploadSubmissionId: "submission-1",
          submissionPrincipal: "anonymous_upload_link",
          agreementVersion: "patient-upload-link-v1",
          agreementAcceptedAt: expect.any(String),
        }),
      }),
    );
    expect(completeManagedPatientUploadLinkSubmission).toHaveBeenCalledWith({
      submissionId: "submission-1",
      documentId: "doc-1",
    });
  });

  it("does not upload when a competing request consumed the link", async () => {
    vi.mocked(claimManagedPatientUploadLinkSubmission).mockResolvedValue(null);
    const formData = recoveredReportFormData();
    vi.mocked(parseManagedPatientPublicUploadFormData).mockResolvedValue(
      formData,
    );

    const result = await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/recovered-reports",
        { method: "POST" },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(410);
    expect(uploadRecoveredReport).not.toHaveBeenCalled();
  });

  it("records failed recovery after the claim", async () => {
    vi.mocked(uploadRecoveredReport).mockRejectedValue(new Error("r2 down"));
    const formData = recoveredReportFormData();
    vi.mocked(parseManagedPatientPublicUploadFormData).mockResolvedValue(
      formData,
    );

    const result = await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links/token-1/recovered-reports",
        { method: "POST" },
      ),
      params: { token: "token-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(500);
    expect(failManagedPatientUploadLinkSubmission).toHaveBeenCalledWith({
      submissionId: "submission-1",
      failureCode: "upload_failed",
    });
  });
});

function recoveredReportFormData() {
  const formData = new FormData();
  formData.set("agreementAccepted", "true");
  formData.append("pages", uploadFile("a", "page-1.jpg", "image/jpeg"));
  formData.append("pages", uploadFile("b", "page-2.jpg", "image/jpeg"));
  return formData;
}

function uploadFile(contents: string, name: string, type: string) {
  const file = new File([contents], name, { type });
  if (typeof file.arrayBuffer !== "function") {
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => new TextEncoder().encode(contents).buffer,
    });
  }
  return file;
}
