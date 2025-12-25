import { fallbackDictionary } from "~/lib/i18n/dictionaries";
import type { TranslationDictionary } from "~/lib/i18n/types";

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

type AttentionReasonBaseConfig = Omit<
  AttentionReasonConfig,
  "label" | "description"
>;

const attentionReasonBaseConfig: Record<
  AttentionReason,
  AttentionReasonBaseConfig
> = {
  unread_message: {
    defaultSeverity: "high",
    icon: "MessageSquare",
    slaMinutes: 30,
  },
  overdue_todo: {
    defaultSeverity: "high",
    icon: "AlertTriangle",
    slaMinutes: 60,
  },
  due_soon_todo: {
    defaultSeverity: "medium",
    icon: "Clock",
    slaMinutes: 120,
  },
  new_document: {
    defaultSeverity: "medium",
    icon: "FileStack",
    slaMinutes: 180,
  },
  manual_review: {
    defaultSeverity: "critical",
    icon: "FlagTriangleRight",
    slaMinutes: 15,
  },
  pending_invite: {
    defaultSeverity: "low",
    icon: "UserPlus",
    slaMinutes: 1440,
  },
  guideline_alert: {
    defaultSeverity: "medium",
    icon: "Stethoscope",
    slaMinutes: 240,
  },
  compliance_audit: {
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
  dictionary: TranslationDictionary = fallbackDictionary,
): AttentionReasonConfig {
  const labels = dictionary.supportWorkspace.queue.attentionReasons;
  const descriptions =
    dictionary.supportWorkspace.queue.attentionReasonDescriptions;
  return {
    ...attentionReasonBaseConfig[reason],
    label: labels[reason],
    description: descriptions[reason],
  };
}

export const attentionReasonConfig: Record<
  AttentionReason,
  AttentionReasonConfig
> = Object.fromEntries(
  ATTENTION_REASONS.map((reason) => [
    reason,
    getAttentionConfig(reason, fallbackDictionary),
  ]),
) as Record<AttentionReason, AttentionReasonConfig>;
