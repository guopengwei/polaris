import type { DocumentTextPayload } from "~/lib/services/patient-dashboard/types";

type FetcherState = "idle" | "loading" | "submitting";

export function getCurrentDocumentFullText(
  payload: unknown,
  documentId: string,
): string | null {
  if (!isDocumentTextPayload(payload) || payload.documentId !== documentId) {
    return null;
  }
  return payload.markdown ?? payload.extractedText ?? null;
}

export function shouldLoadDocumentText({
  tabValue,
  fetcherState,
  payload,
  documentId,
  insightUpdatedAt,
  lastRequestedDocumentId,
  lastRequestedInsightUpdatedAt,
}: {
  tabValue: string;
  fetcherState: FetcherState;
  payload: unknown;
  documentId: string;
  insightUpdatedAt?: string | null;
  lastRequestedDocumentId?: string | null;
  lastRequestedInsightUpdatedAt?: string | null;
}): boolean {
  if (tabValue !== "full-text" || fetcherState !== "idle") {
    return false;
  }

  const currentInsightUpdatedAt = insightUpdatedAt ?? null;
  if (isDocumentTextPayload(payload) && payload.documentId === documentId) {
    return (
      currentInsightUpdatedAt !== null &&
      payload.updatedAt !== currentInsightUpdatedAt
    );
  }
  if (
    lastRequestedDocumentId === documentId &&
    (lastRequestedInsightUpdatedAt ?? null) === currentInsightUpdatedAt &&
    payload !== undefined
  ) {
    return false;
  }
  return true;
}

function isDocumentTextPayload(
  payload: unknown,
): payload is DocumentTextPayload {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "documentId" in payload &&
    typeof payload.documentId === "string"
  );
}
