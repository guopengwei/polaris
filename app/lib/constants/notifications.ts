/**
 * Notification event types for support workspace and caregiver relationships
 */

export const SUPPORT_NOTIFICATION_EVENTS = [
  "caregiver.invitation_sent",
  "caregiver.invitation_accepted",
  "caregiver.invitation_declined",
  "caregiver.invitation_cancelled",
  "caregiver.invitation_resent",
  "caregiver.invitation_expired",
  "caregiver.role_changed",
  "caregiver.permission_updated",
  "caregiver.access_revoked",
  "caregiver.manage_access_requested",
  "caregiver.manage_access_approved",
  "caregiver.manage_access_denied",
  "caregiver.invite_expiring",
  "patient_attention.created",
  "patient_attention.cleared",
] as const;

export type SupportNotificationEvent =
  (typeof SUPPORT_NOTIFICATION_EVENTS)[number];

export type NotificationAudience = "patient" | "caregiver" | "admin";

export const notificationAudienceMap: Record<
  SupportNotificationEvent,
  NotificationAudience[]
> = {
  "caregiver.invitation_sent": ["caregiver"],
  "caregiver.invitation_accepted": ["patient"],
  "caregiver.invitation_declined": ["patient"],
  "caregiver.invitation_cancelled": ["caregiver"],
  "caregiver.invitation_resent": ["caregiver"],
  "caregiver.invitation_expired": ["patient", "caregiver"],
  "caregiver.role_changed": ["caregiver"],
  "caregiver.permission_updated": ["caregiver"],
  "caregiver.access_revoked": ["caregiver"],
  "caregiver.manage_access_requested": ["patient"],
  "caregiver.manage_access_approved": ["caregiver"],
  "caregiver.manage_access_denied": ["caregiver"],
  "caregiver.invite_expiring": ["patient"],
  "patient_attention.created": ["caregiver"],
  "patient_attention.cleared": ["caregiver"],
};

export type NotificationPriority = "low" | "normal" | "high";

export const notificationPriorityMap: Record<
  SupportNotificationEvent,
  NotificationPriority
> = {
  "caregiver.invitation_sent": "normal",
  "caregiver.invitation_accepted": "normal",
  "caregiver.invitation_declined": "low",
  "caregiver.invitation_cancelled": "low",
  "caregiver.invitation_resent": "normal",
  "caregiver.invitation_expired": "low",
  "caregiver.role_changed": "normal",
  "caregiver.permission_updated": "normal",
  "caregiver.access_revoked": "high",
  "caregiver.manage_access_requested": "normal",
  "caregiver.manage_access_approved": "normal",
  "caregiver.manage_access_denied": "normal",
  "caregiver.invite_expiring": "normal",
  "patient_attention.created": "normal",
  "patient_attention.cleared": "low",
};

export function isSupportNotificationEvent(
  value: unknown,
): value is SupportNotificationEvent {
  return (
    typeof value === "string" &&
    SUPPORT_NOTIFICATION_EVENTS.includes(value as SupportNotificationEvent)
  );
}

/**
 * Base payload for all caregiver notification events
 */
export interface BaseCaregiverNotificationPayload {
  relationshipId: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  caregiverId: string;
  caregiverName: string;
  caregiverEmail: string;
  timestamp: string;
}

/**
 * Notification event payloads
 */
export type CaregiverNotificationPayload = BaseCaregiverNotificationPayload & {
  event: SupportNotificationEvent;
  // Event-specific data
  relationship?: string;
  invitationExpiresAt?: string;
  acceptedAt?: string;
  declinedAt?: string;
  cancelledAt?: string;
  revokedAt?: string;
  permissionLevel?: "view" | "edit" | "manage";
  decisionId?: string;
  previousPermission?: "view" | "edit" | "manage";
  newPermission?: "view" | "edit" | "manage";
  updatedBy?: string;
  reason?: string;
};
