import type { GenerateContentResponse, Part } from "@google/genai";

function extractTextFromPart(part: Part): string {
  return typeof part.text === "string" ? part.text : "";
}

export function getResponseText(response: GenerateContentResponse): string {
  if (typeof response.text === "string" && response.text.trim().length > 0) {
    return response.text;
  }

  const segments =
    response.candidates
      ?.flatMap((candidate) => {
        const parts = candidate.content?.parts ?? [];
        return parts.map(extractTextFromPart).filter(Boolean);
      })
      .filter((segment) => segment.length > 0) ?? [];

  return segments.join("\n");
}
