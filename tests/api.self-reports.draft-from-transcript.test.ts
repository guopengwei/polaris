import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireUser,
  mockResolveEffectiveAiLanguageResolution,
  mockCreateSelfReportDraftFromTranscript,
} = vi.hoisted(() => ({
  mockRequireUser: vi.fn(),
  mockResolveEffectiveAiLanguageResolution: vi.fn(),
  mockCreateSelfReportDraftFromTranscript: vi.fn(),
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("~/lib/voice/self-report-draft.server", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/voice/self-report-draft.server")
  >("~/lib/voice/self-report-draft.server");
  return {
    ...actual,
    createSelfReportDraftFromTranscript:
      mockCreateSelfReportDraftFromTranscript,
  };
});

import { action } from "~/routes/api/self-reports.draft-from-transcript";

describe("self-report transcript draft API", () => {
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
    mockCreateSelfReportDraftFromTranscript.mockResolvedValue({
      category: "symptom",
      symptom: "Fatigue",
      severity: "moderate",
      recordedAt: "2026-06-01",
      notes: "Fatigue after treatment.",
      safetyReminder: false,
    });
  });

  it("rejects non-patient roles", async () => {
    mockRequireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    });

    const result = await action({
      request: new Request(
        "https://polaris.test/api/self-reports/draft-from-transcript",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            transcript: "Fatigue after treatment.",
            recordedAtFallback: "2026-06-01",
          }),
        },
      ),
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(403);
  });

  it("rejects empty transcript", async () => {
    const result = await action({
      request: new Request(
        "https://polaris.test/api/self-reports/draft-from-transcript",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            transcript: " ",
            recordedAtFallback: "2026-06-01",
          }),
        },
      ),
      context: { cloudflare: { env: {} } },
      params: {},
    } as never);

    expect((result as { init?: { status?: number } }).init?.status).toBe(400);
    expect(mockCreateSelfReportDraftFromTranscript).not.toHaveBeenCalled();
  });

  it("rejects the disabled staging provider credential", async () => {
    const result = await action({
      request: new Request(
        "https://polaris.test/api/self-reports/draft-from-transcript",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            transcript: "Fatigue after treatment.",
            recordedAtFallback: "2026-06-01",
          }),
        },
      ),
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
    expect(mockCreateSelfReportDraftFromTranscript).not.toHaveBeenCalled();
  });

  it("returns a draft without persisting a self-report", async () => {
    const result = await action({
      request: new Request(
        "https://polaris.test/api/self-reports/draft-from-transcript",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            transcript: "Fatigue after treatment.",
            recordedAtFallback: "2026-06-01",
          }),
        },
      ),
      context: {
        cloudflare: {
          env: {
            GEMINI_API_KEY: "test-key",
            GEMINI_MODEL: "gemini-4-hydrogen",
          },
        },
      },
      params: {},
    } as never);

    expect(mockCreateSelfReportDraftFromTranscript).toHaveBeenCalledWith(
      expect.objectContaining({
        transcript: "Fatigue after treatment.",
        language: "en",
        recordedAtFallback: "2026-06-01",
        model: "gemini-4-hydrogen",
      }),
    );
    expect((result as { data: { status: string } }).data.status).toBe(
      "success",
    );
    expect(
      (result as { data: { draft: { symptom: string } } }).data.draft.symptom,
    ).toBe("Fatigue");
  });
});
