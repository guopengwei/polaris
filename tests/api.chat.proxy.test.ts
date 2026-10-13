import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockRequirePatientWorkspaceCapability = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: mockRequirePatientWorkspaceCapability,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("@workers/shared/metrics", () => ({
  createMetricsDispatcher: () => ({
    record: vi.fn(),
  }),
}));

vi.mock("~/lib/env.server", () => ({
  env: {
    GEMINI_API_KEY: "test-key",
    GEMINI_MODEL: "gemini-test",
  },
}));

describe("chat API proxy guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockResolveRequestLanguage.mockResolvedValue({
      language: "en",
      source: "default",
    });
    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      requestLanguage: "en",
      requestSource: "default",
      storedPreference: null,
      effectiveSource: "default",
    });
  });

  it("requires patientId for caregiver chat requests", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        name: "Caregiver",
      },
    });

    const { action } = await import("~/routes/api/chat");

    const result = (await action({
      request: new Request("https://polaris.test/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId: "session-1",
          messages: [
            {
              id: "m1",
              role: "user",
              parts: [{ type: "text", text: "hi" }],
            },
          ],
        }),
      }),
      context: { cloudflare: { env: {} } },
    } as never)) as {
      init?: { status?: number };
      data: { error: string };
    };

    expect(result.init?.status).toBe(400);
    expect(mockRequirePatientWorkspaceCapability).not.toHaveBeenCalled();
  });

  it("verifies proxy ownership before caregiver chat processing", async () => {
    mockRequireUser.mockResolvedValue({
      user: {
        id: "caregiver-1",
        role: "caregiver_support",
        name: "Caregiver",
      },
    });
    mockRequirePatientWorkspaceCapability.mockResolvedValue({
      proxyPatient: {
        id: "proxy-1",
        role: "patient",
        name: "Proxy Patient",
      },
      billingUserId: "caregiver-1",
    });

    const { action } = await import("~/routes/api/chat");

    const result = (await action({
      request: new Request("https://polaris.test/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          patientId: "proxy-1",
          sessionId: "session-1",
          messages: [],
        }),
      }),
      context: { cloudflare: { env: {} } },
    } as never)) as {
      init?: { status?: number };
      data: { error: string };
    };

    expect(result.init?.status).toBe(400);
    expect(mockRequirePatientWorkspaceCapability).toHaveBeenCalledWith(
      expect.any(Request),
      "proxy-1",
      "assistant.use",
    );
  });

  it("blocks non-patient, non-caregiver roles", async () => {
    mockRequireUser.mockResolvedValue({
      user: { id: "admin-1", role: "admin", name: "Admin" },
    });

    const { action } = await import("~/routes/api/chat");

    const result = (await action({
      request: new Request("https://polaris.test/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
      context: { cloudflare: { env: {} } },
    } as never)) as {
      init?: { status?: number };
      data: { error: string };
    };

    expect(result.init?.status).toBe(403);
    expect(mockRequirePatientWorkspaceCapability).not.toHaveBeenCalled();
  });
});

vi.mock("~/lib/database/db.server", () => ({
  db: {
    query: {
      user: {
        findFirst: vi.fn(async () => ({
          id: "proxy-1",
          name: "Proxy Patient",
        })),
      },
    },
  },
}));
