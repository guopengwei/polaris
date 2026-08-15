export type DashboardAttentionKind =
  | "flagged_biomarker"
  | "task"
  | "document"
  | "all_clear";

export function resolveDashboardAttention(input: {
  flaggedBiomarkers: number;
  pendingTodos: number;
  pendingDocuments: number;
}): DashboardAttentionKind {
  if (input.flaggedBiomarkers > 0) return "flagged_biomarker";
  if (input.pendingTodos > 0) return "task";
  if (input.pendingDocuments > 0) return "document";
  return "all_clear";
}
