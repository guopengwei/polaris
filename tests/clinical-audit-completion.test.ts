import { GeminiAdapter } from "@workers/ai/adapters/gemini";
import { processPatientEducationJob } from "@workers/pro-reports/index";
import { CircuitBreaker } from "@workers/shared/circuit-breaker";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ generate: vi.fn(), enqueue: vi.fn() }));
vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = { generateContent: mock.generate };
    },
  };
});
vi.mock("@workers/shared/patient-snapshot", () => ({
  loadSnapshotByIdFromDb: async () => ({
    id: "snapshot",
    patientId: "patient",
    inputHash: "hash",
    summary: "Source",
  }),
}));
vi.mock("~/lib/services/report-pdf-ownership.server", () => ({
  registerReportArtifact: vi.fn(),
  confirmReportArtifact: vi.fn(),
}));
vi.mock("@workers/shared/report-pdf", () => ({
  enqueueReportPdfJob: mock.enqueue,
}));
vi.mock("@workers/shared/bindings", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, getQueueBinding: () => ({ send: vi.fn() }) };
});

// Regression tests for provider completion and bounded retries.
describe("completion boundary review probes", () => {
  beforeEach(() => {
    mock.generate.mockReset();
    mock.enqueue.mockReset();
  });
  it.each(["MAX_TOKENS", "SAFETY", "RECITATION"])(
    "rejects provider-incomplete education: %s",
    async (finishReason) => {
      mock.generate.mockResolvedValueOnce({
        text: "# Report\nCall the care team if",
        candidates: [{ finishReason }],
      });
      const r2 = { get: vi.fn(async () => null), put: vi.fn() };
      await expect(
        processPatientEducationJob(
          {} as never,
          r2 as never,
          { GEMINI_API_KEY: "test" } as never,
          { id: "job", attempt: 1, traceId: "trace" },
          {
            patientId: "patient",
            userId: "user",
            language: "en",
            snapshotId: "snapshot",
            snapshotHash: "hash",
          },
        ),
      ).rejects.toThrow("INCOMPLETE_GEMINI_RESPONSE");
      expect(r2.put).not.toHaveBeenCalled();
      expect(mock.enqueue).not.toHaveBeenCalled();
    },
  );

  it("preserves retryable incomplete-response errors across the adapter boundary", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({
        text: "partial",
        candidates: [{ finishReason: "MAX_TOKENS" }],
      })
      .mockResolvedValueOnce({
        text: "complete",
        candidates: [{ finishReason: "STOP" }],
      });
    const logger = {
      child: () => logger,
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      debug: vi.fn(),
    };
    const adapter = new GeminiAdapter({
      env: { GEMINI_API_KEY: "test", GENAI_PROVIDER_MODE: "google" } as never,
      logger: logger as never,
      breaker: new CircuitBreaker({ failureThreshold: 3, successThreshold: 1 }),
      client: { models: { generateContent } } as never,
      maxAttempts: 3,
      backoffBaseMs: 1,
      backoffMaxMs: 1,
    });
    await expect(
      adapter.generateText({ namespace: "review", prompt: "Source only" }),
    ).resolves.toMatchObject({ text: "complete" });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });
  it("regenerates old unvalidated cached education before export", async () => {
    const response = JSON.stringify({
      status: "insufficient_evidence",
      sections: [
        "diagnosis",
        "plan",
        "medications",
        "sideEffects",
        "dailyLife",
        "contacts",
      ].map((id) => ({ id, entries: [] })),
    });
    mock.generate.mockResolvedValueOnce({
      text: response,
      candidates: [{ finishReason: "STOP" }],
    });
    const r2 = {
      get: vi.fn(async () => ({ text: async () => "Call the care team if" })),
      put: vi.fn().mockResolvedValue({}),
    };
    await processPatientEducationJob(
      {} as never,
      r2 as never,
      { GEMINI_API_KEY: "test" } as never,
      { id: "job", attempt: 2, traceId: "trace" },
      {
        patientId: "patient",
        userId: "user",
        language: "en",
        snapshotId: "snapshot",
        snapshotHash: "hash",
      },
    );
    expect(mock.generate).toHaveBeenCalledOnce();
    expect(mock.generate.mock.calls[0]?.[0].config.tools).toBeUndefined();
    expect(r2.put).toHaveBeenCalledWith(
      expect.stringMatching(
        /^reports\/patient\/professional-source\/patient-education\/job\/attempt-2-[a-f0-9]{64}\.md$/u,
      ),
      expect.any(String),
      expect.objectContaining({
        customMetadata: expect.objectContaining({
          completion: "STOP",
          contractVersion: "3",
          snapshotHash: "hash",
        }),
      }),
    );
    // Generation alone must not publish a PDF before canonical acceptance.
    expect(mock.enqueue).not.toHaveBeenCalled();
  });

  it.each([500, 502, 503, 429])(
    "retries structured provider status %s without exposing its payload",
    async (status) => {
      const generateContent = vi
        .fn()
        .mockRejectedValueOnce(
          Object.assign(new Error("sensitive provider payload"), { status }),
        )
        .mockResolvedValueOnce({
          text: "complete",
          candidates: [{ finishReason: "STOP" }],
        });
      const logger = {
        child: () => logger,
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
      };
      const adapter = new GeminiAdapter({
        env: { GEMINI_API_KEY: "test", GENAI_PROVIDER_MODE: "google" } as never,
        logger: logger as never,
        breaker: new CircuitBreaker({
          failureThreshold: 3,
          successThreshold: 1,
        }),
        client: { models: { generateContent } } as never,
        maxAttempts: 2,
        backoffBaseMs: 1,
        backoffMaxMs: 1,
      });
      await expect(
        adapter.generateText({ namespace: "review", prompt: "source" }),
      ).resolves.toMatchObject({ text: "complete" });
      expect(generateContent).toHaveBeenCalledTimes(2);
      expect(JSON.stringify(logger.warn.mock.calls)).not.toContain(
        "sensitive provider payload",
      );
    },
  );
});
