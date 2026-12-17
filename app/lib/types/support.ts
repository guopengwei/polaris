import type {
  AttentionReason,
  AttentionSeverity,
} from "~/lib/constants/attention";

export type PatientQueueItem = {
  patientId: string;
  displayName: string;
  actionCounts?: { input: number; service: number; total: number };
  diagnosis: string | null;
  attention: {
    primaryReason: AttentionReason;
    severity: AttentionSeverity;
    detectedAt: string;
    summary: string;
    summaries: AttentionSummaryEntry[];
    reasons: AttentionReason[];
  };
  unreadCounts: {
    messages: number;
    tasks: number;
    documents: number;
  };
};

export type PatientWorkspaceTab =
  | "summary"
  | "documents"
  | "messages"
  | "tasks"
  | "reports"
  | "professional-tools"
  | "access"
  | "research-contribution"
  | "guidelines"
  | "trials"
  | "biomarkers"
  | "timeline"
  | "assistant"
  | "self-reports"
  | "deep-search"
  | "second-opinion"
  | "molecular-tumor-board";

export const SUPPORT_TASK_COLUMNS = ["todo", "in_progress", "done"] as const;
export type SupportTaskColumnValue = (typeof SUPPORT_TASK_COLUMNS)[number];

export const SUPPORT_TASK_PRIORITIES = [
  "low",
  "normal",
  "high",
  "urgent",
] as const;
export type SupportTaskPriority = (typeof SUPPORT_TASK_PRIORITIES)[number];

export type SupportTaskItem = {
  id: string;
  completionConflict?: boolean;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: SupportTaskPriority;
  position: number;
  assignee: {
    id: string;
    name: string | null;
  } | null;
};

export type SupportTaskColumn = {
  id: SupportTaskColumnValue;
  title: string;
  description: string;
  tasks: SupportTaskItem[];
};

export type SupportTaskBoard = SupportTaskColumn[];

export type AttentionSummaryEntry = {
  reason: AttentionReason;
  count?: number;
};
