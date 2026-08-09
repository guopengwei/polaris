import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ASSISTANT_AI_RELEASE_NOT_APPROVED_CODE,
  isAssistantAiReleaseApproved,
} from "~/lib/assistant/release";

const mocks = vi.hoisted(() => ({
  claimTurn: vi.fn(),
  createAssistantMessage: vi.fn(),
  createGoogle: vi.fn(),
  ensureLatestSnapshot: vi.fn(),
  enforceRateLimit: vi.fn(),
  generateText: vi.fn(),
  getMessages: vi.fn(),
  getSession: vi.fn(),
  getTurnState: vi.fn(),
  markTurn: vi.fn(),
  requireUser: vi.fn(),
  touchSession: vi.fn(),
  updateUsage: vi.fn(),
}));

vi.mock("~/lib/env.server", () => ({
  env: {
    GEMINI_API_KEY: "test-key",
    GEMINI_MODEL: "test-model",
    PATIENT_ASSISTANT_AI_RELEASE_APPROVED: "false",
  },
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mocks.requireUser,
}));

vi.mock("~/lib/database/db.server", () => ({ db: {} }));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn().mockResolvedValue({
    language: "en",
    source: "default",
  }),
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution: vi.fn().mockResolvedValue({
    language: "en",
    requestLanguage: "en",
    requestSource: "default",
    storedPreference: null,
    effectiveSource: "default",
  }),
}));

vi.mock("~/lib/i18n/language-observability.server", () => ({
  recordAiLanguageResolution: vi.fn(),
}));

vi.mock("@workers/shared/metrics", () => ({
  createMetricsDispatcher: () => ({ record: vi.fn() }),
}));

vi.mock("@ai-sdk/google", () => ({
  createGoogleGenerativeAI: mocks.createGoogle,
}));

vi.mock("ai", () => ({
  convertToModelMessages: (messages: unknown) => messages,
  generateText: mocks.generateText,
}));

vi.mock("~/lib/services/assistant-context.server", () => ({
  buildAssistantSupplementalContext: vi.fn(),
}));

vi.mock("~/lib/services/patient-context.server", () => ({
  ensureLatestSnapshot: mocks.ensureLatestSnapshot,
}));

vi.mock("~/lib/services/assistant-rate-limit.server", () => ({
  AssistantRateLimitError: class AssistantRateLimitError extends Error {},
  enforceAssistantRateLimit: mocks.enforceRateLimit,
}));

vi.mock("~/lib/services/assistant-workspace.server", () => ({
  claimAssistantUserTurn: mocks.claimTurn,
  createAssistantMessage: mocks.createAssistantMessage,
  getAssistantSession: mocks.getSession,
  getAssistantThreadMessages: mocks.getMessages,
  getAssistantTurnState: mocks.getTurnState,
  markAssistantUserTurnStatus: mocks.markTurn,
  touchAssistantSession: mocks.touchSession,
  updateUsageCounters: mocks.updateUsage,
}));

function chatRequest(text: string) {
  return new Request("https://polaris.test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sessionId: "session-1",
      messages: [
        {
          id: "message-1",
          role: "user",
          parts: [{ type: "text", text }],
        },
      ],
    }),
  });
}

describe("patient Assistant AI release boundary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient", name: "Patient" },
    });
    mocks.getSession.mockResolvedValue({
      id: "session-1",
      status: "active",
    });
    mocks.claimTurn.mockResolvedValue({
      status: "created",
      attemptId: "attempt-1",
    });
    mocks.getMessages.mockResolvedValue([]);
    mocks.getTurnState.mockResolvedValue(null);
    mocks.markTurn.mockResolvedValue(true);
  });

  it("requires the exact literal true", () => {
    expect(isAssistantAiReleaseApproved("true")).toBe(true);
    for (const value of [
      undefined,
      null,
      false,
      true,
      "TRUE",
      " true",
      "true ",
      "1",
      "yes",
    ]) {
      expect(isAssistantAiReleaseApproved(value), String(value)).toBe(false);
    }
  });

  it("blocks non-acute model and context egress before persisting a turn", async () => {
    const { action } = await import("~/routes/api/chat");
    const result = (await action({
      request: chatRequest("Help me prepare questions for my next visit."),
      context: { cloudflare: { env: {} } },
    } as never)) as {
      data: { code?: string };
      init?: { status?: number; headers?: HeadersInit };
    };

    expect(result.init?.status).toBe(503);
    expect(result.data.code).toBe(ASSISTANT_AI_RELEASE_NOT_APPROVED_CODE);
    expect(mocks.getMessages).not.toHaveBeenCalled();
    expect(mocks.createAssistantMessage).not.toHaveBeenCalled();
    expect(mocks.ensureLatestSnapshot).not.toHaveBeenCalled();
    expect(mocks.createGoogle).not.toHaveBeenCalled();
    expect(mocks.generateText).not.toHaveBeenCalled();
  });

  it("keeps deterministic acute escalation available without model egress", async () => {
    const { action } = await import("~/routes/api/chat");
    const result = (await action({
      request: chatRequest("I cannot breathe and have severe chest pain."),
      context: { cloudflare: { env: {} } },
    } as never)) as Response;

    expect(result.status).toBe(200);
    expect(result.headers.get("X-Polaris-Safety-Status")).toBe("escalated");
    expect(await result.text()).toContain("emergency");
    expect(mocks.createAssistantMessage).toHaveBeenCalledTimes(1);
    expect(mocks.enforceRateLimit).not.toHaveBeenCalled();
    expect(mocks.ensureLatestSnapshot).not.toHaveBeenCalled();
    expect(mocks.createGoogle).not.toHaveBeenCalled();
    expect(mocks.generateText).not.toHaveBeenCalled();
  });
});
