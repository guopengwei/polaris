import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/services/user-language.server", () => ({
  getUserLanguagePreference: vi.fn(),
}));

vi.mock("~/lib/services/document-actions.server", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/services/document-actions.server")
  >("~/lib/services/document-actions.server");
  return {
    ...actual,
    enqueueDocumentRetry: vi.fn(),
  };
});

import { serializeLanguage } from "~/lib/i18n/server";
import {
  DocumentActionError,
  enqueueDocumentRetry,
} from "~/lib/services/document-actions.server";
import { getUserLanguagePreference } from "~/lib/services/user-language.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/documents.$documentId.reprocess";
import type { DocumentMutationResponse } from "~/types/documents";

describe("reprocess document API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getUserLanguagePreference).mockResolvedValue(null);
  });

  it("propagates DocumentActionError status codes", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);

    vi.mocked(enqueueDocumentRetry).mockRejectedValue(
      new DocumentActionError("Missing queue", 503),
    );

    const setCookie = await serializeLanguage("en");
    const cookieHeader = setCookie.split(";")[0] ?? "";

    const request = new Request(
      "https://polaris.test/api/documents/doc-1/reprocess",
      {
        method: "POST",
        headers: { Cookie: cookieHeader },
      },
    );

    const result = await action({
      request,
      params: { documentId: "doc-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    const status = (result as { init?: ResponseInit }).init?.status;
    const payload = (result as { data: DocumentMutationResponse }).data;

    expect(status).toBe(503);
    expect(payload).toEqual({
      status: "error",
      message: "Missing queue",
    });
  });

  it("uses stored preference as the language override (ignores url override)", async () => {
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    } as never);
    vi.mocked(getUserLanguagePreference).mockResolvedValue("fr");

    vi.mocked(enqueueDocumentRetry).mockResolvedValue(undefined);

    const request = new Request(
      "https://polaris.test/api/documents/doc-1/reprocess?lang=es",
      {
        method: "POST",
      },
    );

    await action({
      request,
      params: { documentId: "doc-1" },
      context: { cloudflare: { env: {} } },
    } as never);

    expect(enqueueDocumentRetry).toHaveBeenCalledWith(
      expect.objectContaining({ languageOverride: "fr" }),
    );
  });
});
