// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));
vi.mock("~/lib/i18n/server", () => ({ resolveRequestLanguage: vi.fn() }));
vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));
vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));
vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: vi.fn(),
}));
vi.mock("~/lib/services/document-recovery.server", () => ({
  DocumentRecoveryUploadError: class DocumentRecoveryUploadError extends Error {
    constructor(
      message: string,
      public readonly statusCode = 400,
    ) {
      super(message);
    }
  },
  uploadRecoveredReport: vi.fn(),
}));

import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { uploadRecoveredReport } from "~/lib/services/document-recovery.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/documents.recovered-reports";

describe("authenticated recovered report upload API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      requestedLanguage: "en",
      effectiveLanguage: "en",
      language: "en",
      source: "default",
      fallbackReason: null,
    });
    vi.mocked(resolveEffectiveAiLanguageResolution).mockResolvedValue({
      language: "en",
    } as never);
    vi.mocked(uploadRecoveredReport).mockResolvedValue({
      documentId: "doc-1",
      batchId: "batch-1",
      warnings: [],
    } as never);
  });

  it("uploads patient pages as one recovered report", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);

    const formData = new FormData();
    formData.append(
      "pages",
      new File(["a"], "page-1.jpg", { type: "image/jpeg" }),
    );
    formData.append(
      "pages",
      new File(["b"], "page-2.jpg", { type: "image/jpeg" }),
    );

    const response = await action({
      request: new Request(
        "https://polaris.test/api/documents/recovered-reports",
        {
          method: "POST",
          body: formData,
        },
      ),
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect((response as { init?: { status?: number } }).init?.status).toBe(201);
    expect(uploadRecoveredReport).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "patient-1",
        billingUserId: "patient-1",
        actorId: "patient-1",
        pages: expect.any(Array),
      }),
    );
  });

  it("uploads caregiver proxy pages against caregiver billing", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(resolveProxyContext).mockResolvedValue({
      proxyPatient: { id: "proxy-1", role: "patient" },
      billingUserId: "caregiver-1",
    } as never);

    const formData = new FormData();
    formData.append("patientId", "proxy-1");
    formData.append(
      "pages",
      new File(["a"], "page-1.jpg", { type: "image/jpeg" }),
    );
    formData.append(
      "pages",
      new File(["b"], "page-2.jpg", { type: "image/jpeg" }),
    );

    await action({
      request: new Request(
        "https://polaris.test/api/documents/recovered-reports",
        {
          method: "POST",
          body: formData,
        },
      ),
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect(resolveProxyContext).toHaveBeenCalledWith("caregiver-1", "proxy-1");
    expect(uploadRecoveredReport).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "proxy-1",
        billingUserId: "caregiver-1",
        actorId: "caregiver-1",
      }),
    );
  });
});
