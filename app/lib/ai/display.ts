const GEMINI_MODEL_IDENTIFIER = /\bgemini-[\w-]+(?:\.[\w-]+)*/giu;
const GOOGLE_GEMINI_NAME = /\bGoogle Gemini\b/giu;
const GEMINI_NAME = /\bGemini\b/giu;

export function redactAiModelNames(value: string): string {
  return value
    .replace(GEMINI_MODEL_IDENTIFIER, "AI service")
    .replace(GOOGLE_GEMINI_NAME, "Google AI")
    .replace(GEMINI_NAME, "AI service");
}
