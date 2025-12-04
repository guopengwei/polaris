import type { DocumentStatus } from "~/lib/services/patient-dashboard.server";

const DEFAULT_STATUS_LABELS: Record<DocumentStatus, string> = {
  pending: "Pending",
  processing: "Processing",
  manual_review: "Manual review",
  ready: "Ready",
  failed: "Failed",
  archived: "Archived",
};

export function getDocumentStatusLabel(status: DocumentStatus): string {
  return DEFAULT_STATUS_LABELS[status] ?? status.replace(/_/gu, " ");
}
