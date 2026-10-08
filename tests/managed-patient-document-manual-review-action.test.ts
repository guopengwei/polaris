// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  resolveProxyContext: vi.fn(),
  resolveRequestLanguage: vi.fn(),
  updateDocumentMarkdown: vi.fn(),
  saveLegacyDocumentReviewDraft: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mocks.requireUser,
}));

vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: mocks.resolveProxyContext,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mocks.resolveRequestLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", async () => {
  const { en } = await import("~/lib/i18n/locales/en");
  return { getMergedDictionary: () => en };
});

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/services/document-actions.server", () => {
  class DocumentActionError extends Error {
    statusCode = 400;
  }
  return {
    DocumentActionError,
    enqueueDocumentRetry: vi.fn(),
    updateDocumentPriority: vi.fn(),
  };
});

vi.mock("~/lib/services/document-annotations.server", () => {
  class DocumentAnnotationError extends Error {
    statusCode = 400;
  }
  return {
    DocumentAnnotationError,
    createDocumentAnnotation: vi.fn(),
  };
});

vi.mock("~/lib/services/document-insights.server", () => {
  class DocumentInsightError extends Error {
    statusCode: number;

    constructor(message: string, statusCode = 400) {
      super(message);
      this.statusCode = statusCode;
    }
  }
  return {
    DocumentInsightError,
    updateDocumentMarkdown: mocks.updateDocumentMarkdown,
  };
});

vi.mock("~/lib/services/legacy-document-review.server", () => ({
  saveLegacyDocumentReviewDraft: mocks.saveLegacyDocumentReviewDraft,
}));

vi.mock("~/lib/services/patient-dashboard.server", () => ({
  getPatientDocumentDetail: vi.fn(),
}));

vi.mock("~/routes/dashboard/documents.$documentId", () => ({
  default: () => null,
  meta: () => [],
  shouldRevalidate: () => true,
}));

import { action } from "~/routes/dashboard/managed-patients.$proxyPatientId/documents.$documentId";

describe("managed-patient document manual review action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_oncologist" },
    });
    mocks.resolveRequestLanguage.mockResolvedValue({ language: "en" });
    mocks.resolveProxyContext.mockResolvedValue({
      proxyPatient: { id: "proxy-patient-1" },
      billingUserId: "caregiver-1",
    });
    mocks.saveLegacyDocumentReviewDraft.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: {
          Location:
            "/dashboard/managed-patients/proxy-patient-1/documents/document-1?attention=document%3Adocument-1",
        },
      }),
    );
  });

  it("retains text-only review as a draft and opens the guided decision", async () => {
    const formData = new FormData();
    formData.set("intent", "complete-manual-review");
    formData.set("markdown", "# Reviewed findings\n\nConfirmed source text.");
    formData.set("summary", "Reviewed findings");

    const response = (await action({
      request: new Request(
        "https://polaris.test/dashboard/managed-patients/proxy-patient-1/documents/document-1",
        { method: "POST", body: formData },
      ),
      params: {
        proxyPatientId: "proxy-patient-1",
        documentId: "document-1",
      },
      context: { cloudflare: { env: {} } },
    } as never)) as Response;

    expect(mocks.resolveProxyContext).toHaveBeenCalledWith(
      "caregiver-1",
      "proxy-patient-1",
    );
    expect(mocks.saveLegacyDocumentReviewDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        documentId: "document-1",
        patientId: "proxy-patient-1",
        actorId: "caregiver-1",
        markdown: expect.stringMatching(
          /^# Reviewed findings\r?\n\s*\r?\nConfirmed source text\.$/u,
        ),
      }),
    );
    expect(mocks.updateDocumentMarkdown).not.toHaveBeenCalled();
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toContain(
      "attention=document%3Adocument-1",
    );
  });
});
