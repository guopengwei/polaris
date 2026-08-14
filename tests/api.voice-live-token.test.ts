import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireUser,
  mockResolveEffectiveAiLanguageResolution,
  mockCreateToken,
} = vi.hoisted(() => ({
  mockRequireUser: vi.fn(),
  mockResolveEffectiveAiLanguageResolution: vi.fn(),
  mockCreateToken: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(function GoogleGenAI() {
    return {
      authTokens: {
        create: mockCreateToken,
      },
    };
  }),
  Modality: {
    AUDIO: "AUDIO",
  },
}));

import { action } from "~/routes/api/voice.live-token";

describe("voice live token API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    });
    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      requestLanguage: "en",
      requestSource: "default",
      storedPreference: null,
      effectiveSource: "default",
    });
    mockCreateToken.mockResolvedValue({
      name: "ephemeral-token-1",
    });
  });

  it("rejects non-patient roles", async () => {
    mockRequireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    });

    const result = await action({
      request: new Request("https://polaris.test/api/voice/live-token", {
        method: "POST",
      }),
      context: { cloudflare: { env: { GEMINI_API_KEY: "secret" } } },
      params: {},
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(403);
    expect(mockCreateToken).not.toHaveBeenCalled();
  });

  it("returns 503 when Gemini is not configured", async () => {
    const result = await action({
      request: new Request("https://polaris.test/api/voice/live-token", {
        method: "POST",
      }),
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(503);
  });

  it("rejects the disabled staging provider credential", async () => {
    const result = await action({
      request: new Request("https://polaris.test/api/voice/live-token", {
        method: "POST",
      }),
      context: {
        cloudflare: {
          env: {
            ENVIRONMENT: "staging",
            GEMINI_API_KEY: "staging-disabled-provider-key",
          },
        },
      },
      params: {},
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(503);
    expect(mockCreateToken).not.toHaveBeenCalled();
  });

  it("creates a constrained one-use Live token without exposing the API key", async () => {
    const result = await action({
      request: new Request("https://polaris.test/api/voice/live-token", {
        method: "POST",
      }),
      context: {
        cloudflare: {
          env: {
            GEMINI_API_KEY: "long-lived-secret",
            GEMINI_LIVE_MODEL: "gemini-3.1-flash-live-preview",
          },
        },
      },
      params: {},
    } as never);

    expect(mockCreateToken).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          uses: 1,
          liveConnectConstraints: expect.objectContaining({
            model: "gemini-3.1-flash-live-preview",
          }),
          lockAdditionalFields: expect.arrayContaining([
            "responseModalities",
            "systemInstruction",
            "inputAudioTranscription",
          ]),
        }),
      }),
    );
    expect(JSON.stringify((result as { data: unknown }).data)).not.toContain(
      "long-lived-secret",
    );
    expect((result as { data: { token: string } }).data.token).toBe(
      "ephemeral-token-1",
    );
  });
});
