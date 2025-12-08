const RAW_SUPPORTED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
] as const;

export const SUPPORTED_DOCUMENT_MIME_TYPES = RAW_SUPPORTED_MIME_TYPES;

export const SUPPORTED_DOCUMENT_MIME_SET = new Set<string>(
  RAW_SUPPORTED_MIME_TYPES,
);

export type SupportedDocumentMimeType =
  (typeof RAW_SUPPORTED_MIME_TYPES)[number];

export type GeminiIngestStrategy = "gemini_pdf" | "gemini_image";

function normaliseContentType(input: string): string {
  return input.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function resolveGeminiIngestStrategy(
  contentType: string,
): GeminiIngestStrategy | null {
  const normalised = normaliseContentType(contentType);
  if (
    normalised === "application/pdf" ||
    normalised ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    normalised === "application/msword"
  ) {
    return "gemini_pdf";
  }
  if (normalised === "image/jpeg" || normalised === "image/png") {
    return "gemini_image";
  }
  return null;
}
