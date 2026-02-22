import { GoogleGenAI } from "@google/genai";
import { HttpError } from "@workers/shared/errors";
import type { RouteContext } from "@workers/shared/router";

export function createGeminiClient<E extends Env>(
  context: RouteContext<E>,
): GoogleGenAI {
  const apiKey = (context.env as E & { GEMINI_API_KEY?: string })
    .GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(500, "GEMINI_API_KEY is not configured", {
      code: "gemini_key_missing",
    });
  }

  return new GoogleGenAI({ apiKey });
}
