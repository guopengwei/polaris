import type { ClinicalReviewKind } from "~/lib/case-refresh/types";
import { parseInsightMetadata } from "~/lib/documents/metadata-contracts";
import { hasDocumentProviderTimeout } from "~/lib/documents/provider-timeout";
import type { DocumentStatus } from "~/lib/documents/status-machine";
import { DOCUMENT_HANDLERS, reviewHandler } from "./patient-action-registry";

type Insight = {
  insightMetadata: string | null;
  extractionMetadata: string | null;
};
export function classifyReviewTask(
  task: { kind: ClinicalReviewKind; status: string; reasonCode: string | null },
  doc: { status: DocumentStatus } | undefined,
  insight: Insight | undefined,
  terminalReason: string | null | undefined,
) {
  const open =
    ["open", "claimed"].includes(task.status) &&
    !(
      task.kind === "document_review" &&
      doc &&
      ["ready", "archived"].includes(doc.status)
    );
  const reasonCode =
    parseInsightMetadata(insight?.insightMetadata)?.manualReviewReason ??
    task.reasonCode ??
    terminalReason ??
    task.kind;
  const technical =
    doc?.status === "manual_review" && hasDocumentProviderTimeout(insight);
  const kind = technical ? "failure" : reviewHandler(task.kind, reasonCode);
  const group = !open
    ? "resolved"
    : kind === "failure" || kind === "configuration"
      ? "service"
      : "input";
  return { open, reasonCode, technical, kind, group } as const;
}

export function classifyActionDocument(
  status: DocumentStatus,
  insight: Insight | undefined,
) {
  const metadata = parseInsightMetadata(insight?.insightMetadata);
  const reason = metadata?.manualReviewReason ?? "document_review";
  const retryable =
    status === "failed" ||
    (status === "manual_review" && hasDocumentProviderTimeout(insight));
  const kind = retryable
    ? "failure"
    : reason in DOCUMENT_HANDLERS
      ? DOCUMENT_HANDLERS[reason as keyof typeof DOCUMENT_HANDLERS]
      : "document";
  const group =
    status === "ready" && metadata?.needsManualReview !== true
      ? "resolved"
      : retryable || kind === "configuration"
        ? "service"
        : "input";
  return { reason, retryable, kind, group } as const;
}

export function documentReferences(value: string) {
  const references: unknown = JSON.parse(value);
  if (!Array.isArray(references)) return [];
  return references.flatMap((reference: unknown) => {
    if (typeof reference === "string") return [reference];
    if (reference && typeof reference === "object") {
      const record = reference as Record<string, unknown>;
      const id = record.sourceDocumentId ?? record.documentId;
      return typeof id === "string" ? [id] : [];
    }
    return [];
  });
}
