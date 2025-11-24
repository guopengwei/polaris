export const ATTENTION_SEVERITIES = [
  "low",
  "medium",
  "high",
  "critical",
] as const;
export type AttentionSeverity = (typeof ATTENTION_SEVERITIES)[number];

export const ATTENTION_STATUSES = ["open", "snoozed", "cleared"] as const;
export type AttentionStatus = (typeof ATTENTION_STATUSES)[number];

export const ATTENTION_REASONS = [
  "unread_message",
  "overdue_todo",
  "due_soon_todo",
  "new_document",
  "manual_review",
  "pending_invite",
  "guideline_alert",
  "compliance_audit",
] as const;

export type AttentionReason = (typeof ATTENTION_REASONS)[number];

export type AttentionReasonConfig = {
  label: string;
  description: string;
  defaultSeverity: AttentionSeverity;
  icon: string;
  slaMinutes: number;
};

export const attentionReasonConfig: Record<
  AttentionReason,
  AttentionReasonConfig
> = {
  unread_message: {
    label: "Unread message",
    description:
      "A patient or caregiver sent a new message that has not been acknowledged.",
    defaultSeverity: "high",
    icon: "MessageSquare",
    slaMinutes: 30,
  },
  overdue_todo: {
    label: "Overdue task",
    description:
      "A support task assigned to this patient is past its due date.",
    defaultSeverity: "high",
    icon: "AlertTriangle",
    slaMinutes: 60,
  },
  due_soon_todo: {
    label: "Task due soon",
    description: "A task is approaching its due date within 48 hours.",
    defaultSeverity: "medium",
    icon: "Clock",
    slaMinutes: 120,
  },
  new_document: {
    label: "New document",
    description:
      "A recently uploaded document requires review or extraction approval.",
    defaultSeverity: "medium",
    icon: "FileStack",
    slaMinutes: 180,
  },
  manual_review: {
    label: "Manual review",
    description:
      "An administrator or automated process flagged this patient for manual review.",
    defaultSeverity: "critical",
    icon: "FlagTriangleRight",
    slaMinutes: 15,
  },
  pending_invite: {
    label: "Pending invite",
    description:
      "An invitation has not been accepted and is approaching expiration.",
    defaultSeverity: "low",
    icon: "UserPlus",
    slaMinutes: 1440,
  },
  guideline_alert: {
    label: "Guideline alert",
    description: "Guideline or second opinion findings need attention.",
    defaultSeverity: "medium",
    icon: "Stethoscope",
    slaMinutes: 240,
  },
  compliance_audit: {
    label: "Compliance audit",
    description:
      "Compliance or security flagged unusual activity that must be investigated.",
    defaultSeverity: "critical",
    icon: "ShieldAlert",
    slaMinutes: 10,
  },
};

export type AttentionSignal = {
  id: string;
  patientId: string;
  reason: AttentionReason;
  severity: AttentionSeverity;
  status: AttentionStatus;
  detectedAt: Date;
  metadata?: Record<string, unknown>;
};

export function isAttentionReason(value: unknown): value is AttentionReason {
  return (
    typeof value === "string" &&
    ATTENTION_REASONS.includes(value as AttentionReason)
  );
}

export function getAttentionConfig(
  reason: AttentionReason,
): AttentionReasonConfig {
  return attentionReasonConfig[reason];
}
