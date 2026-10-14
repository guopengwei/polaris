import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));

vi.mock("~/lib/services/document-storage.server", () => ({
  uploadPatientDocument: vi.fn(),
}));

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: vi.fn(),
}));

import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { uploadPatientDocument } from "~/lib/services/document-storage.server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/documents";

describe("documents upload API proxy billing", () => {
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
    vi.mocked(uploadPatientDocument).mockResolvedValue({
      documentId: "doc-1",
      warnings: [],
    } as never);
    vi.mocked(requirePatientWorkspaceCapability).mockResolvedValue({
      patientId: "proxy-1",
      billingOwner: { userId: "caregiver-1" },
    } as never);
  });

  it("charges caregiver credits for proxy uploads", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);

    const formData = new FormData();
    formData.append("file", new File(["pdf"], "scan.pdf"));
    formData.append("patientId", "proxy-1");
    formData.append("title", "Biopsy report");
    formData.append("idempotencyKey", "proxy-upload-key-1");
    const request = {
      method: "POST",
      url: "https://polaris.test/api/documents",
      formData: vi.fn().mockResolvedValue(formData),
      headers: new Headers(),
    } as unknown as Request;

    await action({
      request,
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect(requirePatientWorkspaceCapability).toHaveBeenCalledWith(
      request,
      "proxy-1",
      "document.write",
    );
    expect(uploadPatientDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "proxy-1",
        billingUserId: "caregiver-1",
        actorId: "caregiver-1",
        idempotencyKey: "proxy-upload-key-1",
      }),
    );
  });

  it("charges patient credits for self uploads", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);

    const formData = new FormData();
    formData.append("file", new File(["pdf"], "scan.pdf"));
    formData.append("title", "Lab report");
    formData.append("idempotencyKey", "self-upload-key-1");
    const request = {
      method: "POST",
      url: "https://polaris.test/api/documents",
      formData: vi.fn().mockResolvedValue(formData),
      headers: new Headers(),
    } as unknown as Request;

    await action({
      request,
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect(requirePatientWorkspaceCapability).not.toHaveBeenCalled();
    expect(uploadPatientDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: "patient-1",
        billingUserId: "patient-1",
        actorId: "patient-1",
        idempotencyKey: "self-upload-key-1",
      }),
    );
  });
});
