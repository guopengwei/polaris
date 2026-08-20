import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));
vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));
vi.mock("~/lib/services/proxy-patient.server", () => ({
  resolveProxyContext: vi.fn(),
}));
vi.mock("~/lib/services/managed-patient-upload-link.server", () => ({
  createOrGetManagedPatientUploadLink: vi.fn(),
  revokeManagedPatientUploadLink: vi.fn(),
}));

import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  createOrGetManagedPatientUploadLink,
  revokeManagedPatientUploadLink,
} from "~/lib/services/managed-patient-upload-link.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/managed-patient-upload-links";

describe("managed patient upload link caregiver API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveRequestLanguage).mockResolvedValue({
      requestedLanguage: "en",
      effectiveLanguage: "en",
      language: "en",
      source: "default",
      fallbackReason: null,
    });
    vi.mocked(requireUser).mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    } as never);
    vi.mocked(resolveProxyContext).mockResolvedValue({
      proxyPatient: { id: "proxy-1" },
      billingUserId: "caregiver-1",
    } as never);
    vi.mocked(createOrGetManagedPatientUploadLink).mockResolvedValue({
      id: "link-1",
      patientId: "proxy-1",
      status: "active",
      token: "token-1",
      url: "https://polaris.test/upload/managed-patient/token-1",
      tokenHint: "token-1",
      expiresAt: new Date("2026-05-01T00:00:00.000Z"),
      maxUses: 1,
      useCount: 0,
      maxBytes: 20 * 1024 * 1024,
      usedBytes: 0,
      lastUsedAt: null,
      consumedAt: null,
      revokedAt: null,
      createdAt: new Date("2026-04-30T00:00:00.000Z"),
    } as never);
  });

  it("creates a link after validating caregiver ownership", async () => {
    const formData = new FormData();
    formData.set("intent", "create");
    formData.set("proxyPatientId", "proxy-1");

    const result = await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links",
        {
          method: "POST",
          body: formData,
        },
      ),
      context: { cloudflare: { env: { BETTER_AUTH_SECRET: "secret" } } },
      params: {},
    } as never);

    expect(resolveProxyContext).toHaveBeenCalledWith("caregiver-1", "proxy-1");
    expect(createOrGetManagedPatientUploadLink).toHaveBeenCalledWith({
      caregiverId: "caregiver-1",
      patientId: "proxy-1",
      env: { BETTER_AUTH_SECRET: "secret" },
      origin: "https://polaris.test",
    });
    expect((result as { data: { link: { url: string } } }).data.link.url).toBe(
      "https://polaris.test/upload/managed-patient/token-1",
    );
  });

  it("revokes a link after validating caregiver ownership", async () => {
    const formData = new FormData();
    formData.set("intent", "revoke");
    formData.set("proxyPatientId", "proxy-1");
    formData.set("linkId", "link-1");

    await action({
      request: new Request(
        "https://polaris.test/api/managed-patient-upload-links",
        {
          method: "POST",
          body: formData,
        },
      ),
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect(revokeManagedPatientUploadLink).toHaveBeenCalledWith({
      caregiverId: "caregiver-1",
      patientId: "proxy-1",
      linkId: "link-1",
    });
  });
});
