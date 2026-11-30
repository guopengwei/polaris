import { generateGeminiContent } from "@workers/shared/gemini-request";
import { expect, it, vi } from "vitest";

it("returns the original response and cleans up after success and rejection", async () => {
  vi.useFakeTimers();
  try {
    const response = { usageMetadata: { promptTokenCount: 3 } };
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce(response)
      .mockRejectedValueOnce(new Error("invalid"));
    const run = () =>
      generateGeminiContent(
        { generateContent },
        { model: "model", contents: "test" },
        Date.now() + 45,
      );
    expect(await run()).toBe(response);
    await expect(run()).rejects.toThrow("invalid");
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
it("aborts I/O and discards a response returned after the deadline", async () => {
  vi.useFakeTimers();
  try {
    let resolveLate = () => {};
    const late = new Promise<void>((resolve) => {
      resolveLate = resolve;
    });
    const generateContent = vi.fn().mockReturnValue(late);
    const result = generateGeminiContent(
      { generateContent },
      { model: "model", contents: "test" },
      Date.now() + 10,
    );
    const assertion = expect(result).rejects.toMatchObject({
      name: "TimeoutError",
    });
    await vi.advanceTimersByTimeAsync(10);
    await assertion;
    expect(generateContent.mock.calls[0]?.[0].config.abortSignal.aborted).toBe(
      true,
    );
    resolveLate();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it("preserves the deadline error when the SDK immediately rejects on abort", async () => {
  vi.useFakeTimers();
  try {
    const generateContent = vi.fn(
      ({ config }) =>
        new Promise<never>((_, reject) =>
          config.abortSignal.addEventListener("abort", () =>
            reject(new DOMException("transport aborted", "AbortError")),
          ),
        ),
    );
    const result = generateGeminiContent(
      { generateContent },
      { model: "model", contents: "test" },
      Date.now() + 15,
    );
    const assertion = expect(result).rejects.toMatchObject({
      name: "TimeoutError",
    });
    await vi.advanceTimersByTimeAsync(15);
    await assertion;
  } finally {
    vi.useRealTimers();
  }
});
