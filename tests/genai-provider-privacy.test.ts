import { resolveGenaiConfig } from "@workers/lib/genai/config";
import { describe, expect, it } from "vitest";

describe("generative AI provider privacy", () => {
  it.each([undefined, "auto", "unexpected"])(
    "fails closed to Google for legacy mode %s",
    (mode) => {
      const config = resolveGenaiConfig({
        GENAI_PROVIDER_MODE: mode,
        GEMINI_API_KEY: "google-key",
        OPENAI_API_KEY: "fallback-key",
        OPENAI_BASE_URL: "https://openrouter.ai/api/v1",
      } as unknown as Env);

      expect(config.mode).toBe("google");
    },
  );

  it("requires an explicit provider selection before using an OpenAI-compatible endpoint", () => {
    const config = resolveGenaiConfig({
      GENAI_PROVIDER_MODE: "openai",
      OPENAI_API_KEY: "explicit-key",
      OPENAI_BASE_URL: "https://approved.example/v1",
    } as unknown as Env);

    expect(config.mode).toBe("openai");
    expect(config.openAi?.baseUrl).toBe("https://approved.example/v1");
  });

  it("refuses the previously implicit OpenRouter processor", () => {
    const config = resolveGenaiConfig({
      GENAI_PROVIDER_MODE: "openai",
      OPENAI_API_KEY: "key",
      OPENAI_BASE_URL: "https://openrouter.ai/api/v1",
    } as unknown as Env);

    expect(config.openAi).toBeNull();
  });
});
