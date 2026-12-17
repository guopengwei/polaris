import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const getMergedDictionary = vi.fn(() => ({
  common: {
    messages: {
      unauthorized: "Unauthorized",
      forbidden: "Forbidden",
      internalServerError: "Internal Server Error",
    },
  },
}));
const resolveRequestLanguage = vi.fn(async () => ({ language: "en" }));
const readSupportQueueStreamState = vi.fn();
const reportError = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  getCurrentUser,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage,
}));

vi.mock("~/lib/services/support-queue-stream.server", () => ({
  readSupportQueueStreamState,
}));

vi.mock("~/lib/utils/error-reporting.server", () => ({
  reportError,
}));

describe("caregiver queue stream route", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getCurrentUser.mockResolvedValue({
      id: "caregiver-1",
      role: "caregiver_support",
    });
    readSupportQueueStreamState
      .mockResolvedValueOnce({
        caregiverId: "caregiver-1",
        cursor: "cursor-a",
      })
      .mockResolvedValueOnce({
        caregiverId: "caregiver-1",
        cursor: "cursor-b",
      });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("emits queue:update events when the queue cursor changes", async () => {
    const { loader } = await import("~/routes/api.caregiver.queue.stream");
    const request = new Request("http://localhost/api/caregiver/queue/stream");

    const response = await loader({ request } as never);

    expect(response.headers.get("Content-Type")).toBe("text/event-stream");

    const reader = response.body?.getReader();
    expect(reader).toBeDefined();
    const decoder = new TextDecoder();

    const firstChunk = await reader?.read();
    expect(decoder.decode(firstChunk?.value)).toContain('"type":"connected"');

    const nextChunkPromise = reader?.read();
    await vi.advanceTimersByTimeAsync(5000);

    const nextChunk = await nextChunkPromise;
    const nextText = decoder.decode(nextChunk?.value);

    expect(nextText).toContain('"type":"queue:update"');
    expect(nextText).toContain('"cursor":"cursor-b"');
    expect(readSupportQueueStreamState).toHaveBeenCalledTimes(2);
  });

  it("requests fallback refresh when the cursor is unavailable, then recovers", async () => {
    readSupportQueueStreamState.mockReset();
    readSupportQueueStreamState
      .mockRejectedValueOnce(new Error("cursor unavailable"))
      .mockResolvedValueOnce({
        caregiverId: "caregiver-1",
        cursor: "recovered",
      });
    const { loader } = await import("~/routes/api.caregiver.queue.stream");
    const controller = new AbortController();
    const response = await loader({
      request: new Request("http://localhost/api/caregiver/queue/stream", {
        signal: controller.signal,
      }),
    } as never);
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    const first = await reader?.read();
    expect(decoder.decode(first?.value)).toContain('"type":"queue:degraded"');
    const next = reader?.read();
    await vi.advanceTimersByTimeAsync(5000);
    expect(decoder.decode((await next)?.value)).toContain(
      '"cursor":"recovered"',
    );
    controller.abort();
  });

  it("denies authenticated patient roles before opening the stream", async () => {
    getCurrentUser.mockResolvedValue({ id: "patient-1", role: "patient" });
    const { loader } = await import("~/routes/api.caregiver.queue.stream");

    const response = await loader({
      request: new Request("http://localhost/api/caregiver/queue/stream"),
    } as never);

    expect(response.status).toBe(403);
    expect(readSupportQueueStreamState).not.toHaveBeenCalled();
  });
});
