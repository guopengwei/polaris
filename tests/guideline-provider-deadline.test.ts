import type {
  GenerateContentParameters,
  GenerateContentResponse,
  GoogleGenAI,
} from "@google/genai";
import { createGuidelineRecommendations } from "@workers/guideline/prompts";
import { computeGuidelineRetryPlan } from "@workers/guideline/retry";
import { performGuidelineAnalysis } from "@workers/guideline/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createLogger } from "~/lib/observability/logger";

const logger = createLogger("guideline-deadline-test");
function hangingClient() {
  const generateContent = vi.fn(
    (request: GenerateContentParameters) =>
      new Promise<GenerateContentResponse>((_, reject) =>
        request.config?.abortSignal?.addEventListener(
          "abort",
          () => reject(request.config?.abortSignal?.reason),
          { once: true },
        ),
      ),
  );
  const client = { models: { generateContent } } as unknown as GoogleGenAI;
  return { generateContent, client };
}

describe("guideline model deadline", () => {
  afterEach(() => vi.useRealTimers());
  it("aborts recommendation I/O and classifies expiry as retryable provider failure", async () => {
    vi.useFakeTimers();
    const { client, generateContent } = hangingClient();
    const queuedAt = new Date();
    const request = createGuidelineRecommendations(
      client,
      "Synthetic summary",
      2,
      logger,
      "en",
      null,
      Date.now() + 40,
    );
    const failure = request.catch((error: Error) => error);
    await vi.advanceTimersByTimeAsync(40);
    const error = await failure;
    expect(error).toMatchObject({
      code: "guideline_recommendation_provider_error",
      retryable: true,
      cause: { name: "TimeoutError" },
    });
    expect(
      computeGuidelineRetryPlan({
        queuedAt,
        attempts: 1,
        maxAttempts: 3,
        error: error as Error,
      }).retry,
    ).toBe(true);
    const config = generateContent.mock.calls[0]?.[0].config;
    expect(config?.abortSignal?.aborted).toBe(true);
    expect(config?.responseJsonSchema).toBeDefined();
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("gives an analysis repair only the time remaining on its original lease", async () => {
    vi.useFakeTimers();
    const { client, generateContent } = hangingClient();
    generateContent.mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
      return {
        candidates: [{ finishReason: "MAX_TOKENS" }],
      } as GenerateContentResponse;
    });
    const result = performGuidelineAnalysis(
      client,
      "Synthetic summary",
      "guideline",
      "Synthetic content",
      logger,
      "en",
      { deadlineAt: Date.now() + 50 },
    );
    const failure = expect(result).rejects.toMatchObject({
      name: "TimeoutError",
    });
    await vi.advanceTimersByTimeAsync(30);
    const repair = generateContent.mock.calls[1]?.[0];
    expect(repair?.config?.httpOptions?.timeout).toBe(20);
    expect(repair?.config?.responseJsonSchema).toBeDefined();
    await vi.advanceTimersByTimeAsync(20);
    await failure;
    expect(repair?.config?.abortSignal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("avoids an SDK call when preprocessing exhausted the job budget", async () => {
    const { client, generateContent } = hangingClient();
    await expect(
      performGuidelineAnalysis(
        client,
        "summary",
        "guideline",
        "content",
        logger,
        "en",
        { deadlineAt: Date.now() - 1 },
      ),
    ).rejects.toMatchObject({ name: "TimeoutError" });
    expect(generateContent).not.toHaveBeenCalled();
  });
});
