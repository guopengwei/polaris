import type { GenerateContentResponse, Part } from "@google/genai";

function extractTextFromPart(part: Part): string {
  return typeof part.text === "string" ? part.text : "";
}

export function getResponseText(response: GenerateContentResponse): string {
  // 1. Try standard text accessor first
  if (typeof response.text === "string" && response.text.trim().length > 0) {
    return response.text;
  }

  // 2. Handle function accessor (Google GenAI SDK v0.x vs v1.x compat)
  try {
    const legacyAccessor = (
      response as unknown as {
        text?: string | (() => string);
      }
    ).text;

    if (typeof legacyAccessor === "function") {
      const val = legacyAccessor();
      if (typeof val === "string" && val.trim().length > 0) {
        return val;
      }
    }
  } catch (_e) {
    // ignore accessor errors (e.g. due to safety/truncation)
  }

  // 3. Fallback: Collect text segments from all candidates/parts
  // This is crucial when finishReason is MAX_TOKENS as the top-level text accessor might fail/be empty
  const segments =
    response.candidates
      ?.flatMap((candidate) => {
        const parts = candidate.content?.parts ?? [];
        return parts.map(extractTextFromPart).filter(Boolean);
      })
      .filter((segment) => segment.length > 0) ?? [];

  return segments.join("");
}
