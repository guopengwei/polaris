import {
  resolveCachedMtbInterpretation,
  runMtbInterpretation,
} from "@workers/molecular-tumor-board/interpretation";
import { generateGeminiContent } from "@workers/shared/gemini-request";
import { expect, it, vi } from "vitest";

it("propagates an expired interpretation through the cache boundary and discards a late provider result", async () => {
  vi.useFakeTimers();
  try {
    let settleLate!: (value: never) => void;
    const late = new Promise<never>((resolve) => {
      settleLate = resolve;
    });
    const generateContent = vi.fn(() => late);
    const generate = () =>
      runMtbInterpretation({
        prompt: "synthetic",
        generateReport: async (prompt) => {
          await generateGeminiContent(
            { generateContent },
            { model: "pinned-model", contents: prompt },
            Date.now() + 100,
          );
          return "{}";
        },
      });
    const outcome = resolveCachedMtbInterpretation({
      digest: "fixture",
      cached: undefined,
      generate,
    });
    const rejected = expect(outcome).rejects.toMatchObject({
      name: "TimeoutError",
    });
    await vi.advanceTimersByTimeAsync(100);
    await rejected;
    settleLate({} as never);
    expect(vi.getTimerCount()).toBe(0);
    await expect(
      runMtbInterpretation({
        prompt: "synthetic",
        generateReport: async () => "invalid interpretation",
      }),
    ).resolves.toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
