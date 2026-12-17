import {
  parseExtractionMetadata,
  parseInsightMetadata,
} from "./metadata-contracts";

/** Older visual extractions recorded a structured Google failure on a review insight. */
export function hasDocumentProviderTimeout(
  insight:
    | { extractionMetadata: string | null; insightMetadata: string | null }
    | undefined,
) {
  if (
    parseInsightMetadata(insight?.insightMetadata)?.manualReviewReason !==
    "extraction_error"
  )
    return false;
  const diagnostics = parseExtractionMetadata(
    insight?.extractionMetadata,
  )?.providerError;
  if (!diagnostics || typeof diagnostics !== "object") return false;
  const d = diagnostics as Record<string, unknown>;
  return (
    d.provider === "google" &&
    ["file_upload", "file_processing", "generate_content"].includes(
      String(d.operation),
    ) &&
    ([408, 504, 524].includes(Number(d.status)) ||
      d.reason === "DEADLINE_EXCEEDED")
  );
}
