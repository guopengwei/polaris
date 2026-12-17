export type DashboardAttentionKind =
  | "patient_action"
  | "task_conflict"
  | "flagged_biomarker"
  | "task"
  | "document"
  | "all_clear";

export function resolveDashboardAttention(input: {
  flaggedBiomarkers: number;
  pendingTodos: number;
  pendingDocuments: number;
  openPatientActions?: number;
  conflictingTodos?: number;
}): DashboardAttentionKind {
  if ((input.openPatientActions ?? 0) > 0) return "patient_action";
  if ((input.conflictingTodos ?? 0) > 0) return "task_conflict";
  if (input.flaggedBiomarkers > 0) return "flagged_biomarker";
  if (input.pendingTodos > 0) return "task";
  if (input.pendingDocuments > 0) return "document";
  return "all_clear";
}
