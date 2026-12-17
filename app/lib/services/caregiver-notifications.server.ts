import type { Env } from "@workers/shared/bindings";
import { format } from "date-fns";
import type {
  CaregiverNotificationPayload,
  SupportNotificationEvent,
} from "~/lib/constants/notifications";
import {
  notificationAudienceMap,
  notificationPriorityMap,
} from "~/lib/constants/notifications";
import { createLogger } from "~/lib/observability/logger";
import { patientRoutes, supportPatientRoutes } from "~/lib/routes";
import { createEmailService } from "~/lib/services/email-notifications.server";
import { getRelationship } from "./caregiver-access.server";
import {
  caregiverNoticeOrigin,
  invitationInbox,
} from "./caregiver-notice-links.server";

type Delivery = "queued" | "sent" | "failed";

export async function notifyPendingInvitation(
  relationshipId: string,
  patientId: string,
  env?: Env,
  resend = false,
): Promise<Delivery> {
  const grant = await getRelationship(relationshipId);
  if (
    !grant ||
    grant.patientId !== patientId ||
    grant.status !== "pending" ||
    grant.deletedAt ||
    grant.revokedAt ||
    (grant.invitationExpiresAt && grant.invitationExpiresAt <= new Date())
  )
    return "failed";
  return sendCaregiverNotification(
    {
      event: resend
        ? "caregiver.invitation_resent"
        : "caregiver.invitation_sent",
      relationshipId,
      patientId,
      patientName: grant.patient.name,
      patientEmail: grant.patient.email,
      caregiverId: grant.caregiverId,
      caregiverName: grant.caregiver.name,
      caregiverEmail: grant.caregiver.email,
      relationship: grant.relationship ?? undefined,
      invitationExpiresAt: grant.invitationExpiresAt?.toISOString(),
      timestamp: new Date().toISOString(),
    },
    env,
  );
}

const logger = createLogger("caregiver-notifications");

/**
 * Send a caregiver notification email
 */
export async function sendCaregiverNotification(
  payload: CaregiverNotificationPayload,
  env?: Env,
): Promise<Delivery> {
  if (!env) {
    logger.warn("No environment provided - notification will not be sent", {
      event: payload.event,
    });
    return "failed";
  }

  const audiences = notificationAudienceMap[payload.event];
  const priority = notificationPriorityMap[payload.event];

  const emailService = createEmailService(env);

  let delivery: Delivery = "queued";
  // Send to each audience
  for (const audience of audiences) {
    const recipient =
      audience === "patient"
        ? {
            email: payload.patientEmail,
            name: payload.patientName,
          }
        : {
            email: payload.caregiverEmail,
            name: payload.caregiverName,
          };

    try {
      const notificationId = await emailService.sendTemplatedEmail(
        recipient.email,
        getTemplateIdForEvent(payload.event),
        buildTemplateData(payload, env.APP_BASE_URL),
        {
          recipientUserId:
            audience === "patient"
              ? payload.patientId
              : payload.caregiverId === `invitation:${payload.relationshipId}`
                ? undefined
                : payload.caregiverId,
          priority: priority || "normal",
        },
      );
      if (
        payload.event === "caregiver.invitation_sent" ||
        payload.event === "caregiver.invitation_resent"
      ) {
        const row = await env.DB.prepare(
          'SELECT status FROM email_notifications WHERE id=? AND "to"=?',
        )
          .bind(notificationId, recipient.email)
          .first<{ status: string }>();
        if (row?.status === "sent") delivery = "sent";
        else if (row?.status !== "pending" && row?.status !== "processing")
          return "failed";
      }
    } catch {
      logger.error("Caregiver notification failed", {
        event: payload.event,
        audience,
      });
      delivery = "failed";
    }
  }
  return delivery;
}

/**
 * Map notification events to email template IDs
 */
function getTemplateIdForEvent(event: SupportNotificationEvent): string {
  const eventToTemplate: Record<SupportNotificationEvent, string> = {
    "caregiver.invitation_sent": "caregiver_invitation_sent",
    "caregiver.invitation_accepted": "caregiver_invitation_accepted",
    "caregiver.invitation_declined": "caregiver_invitation_accepted", // Reuse accepted template
    "caregiver.invitation_cancelled": "caregiver_invitation_cancelled",
    "caregiver.invitation_resent": "caregiver_invitation_resent",
    "caregiver.invitation_expired": "caregiver_invitation_cancelled", // Reuse cancelled template
    "caregiver.role_changed": "caregiver_permission_updated",
    "caregiver.permission_updated": "caregiver_permission_updated",
    "caregiver.access_revoked": "caregiver_access_revoked",
    "caregiver.manage_access_requested": "manage_access_request_patient",
    "caregiver.manage_access_approved": "caregiver_manage_access_approved",
    "caregiver.manage_access_denied": "caregiver_manage_access_denied",
    "caregiver.invite_expiring": "caregiver_invitation_resent", // Reuse resend template
    "patient_attention.created": "message_received",
    "patient_attention.cleared": "message_received",
  };

  return eventToTemplate[event] || "message_received";
}

/**
 * Build template data from notification payload
 */
function buildTemplateData(
  payload: CaregiverNotificationPayload,
  configuredOrigin: string | undefined,
): Record<string, unknown> {
  const baseUrl = caregiverNoticeOrigin(configuredOrigin);

  const data: Record<string, unknown> = {
    patientId: payload.patientId,
    relationshipId: payload.relationshipId,
    patientName: payload.patientName,
    patientEmail: payload.patientEmail,
    caregiverName: payload.caregiverName,
    caregiverEmail: payload.caregiverEmail,
    relationship: payload.relationship || "",
    dashboardUrl: `${baseUrl}/dashboard`,
    caregiversUrl: `${baseUrl}${patientRoutes.caregivers()}`,
    supportWorkspaceUrl: `${baseUrl}${supportPatientRoutes.workspace(payload.patientId)}`,
  };

  // Add event-specific data
  switch (payload.event) {
    case "caregiver.invitation_sent":
    case "caregiver.invitation_resent":
      data.expirationDate = payload.invitationExpiresAt
        ? format(new Date(payload.invitationExpiresAt), "MMMM d, yyyy")
        : "";
      data.newExpirationDate = payload.invitationExpiresAt
        ? format(new Date(payload.invitationExpiresAt), "MMMM d, yyyy")
        : "";
      // A GET only opens the signed-in caregiver inbox. Acceptance requires
      // its authenticated, grant-specific POST.
      return {
        patientId: payload.patientId,
        relationshipId: payload.relationshipId,
        patientName: payload.patientName,
        caregiverName: payload.caregiverName,
        relationship: payload.relationship ?? "",
        expirationDate: data.expirationDate,
        newExpirationDate: data.newExpirationDate,
        acceptInvitationUrl: invitationInbox(baseUrl),
      };

    case "caregiver.permission_updated":
      data.decisionId = payload.decisionId;
      data.decision = payload.newPermission === "edit" ? "approved" : "denied";
      data.previousPermission =
        formatPermissionLevel(payload.previousPermission) || "View Only";
      data.newPermission =
        formatPermissionLevel(payload.newPermission) || "View Only";
      break;

    default:
      break;
  }

  return data;
}

/**
 * Format permission level for display
 */
function formatPermissionLevel(
  level?: "view" | "edit" | "manage",
): string | undefined {
  const map: Record<string, string> = {
    view: "View Only",
    edit: "Can Manage",
    manage: "Can Manage",
  };
  return level ? map[level] : undefined;
}

/**
 * Helper functions for specific notification events
 */

export async function notifyInvitationSent(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.invitation_sent",
    },
    env,
  );
}

export async function notifyInvitationAccepted(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.invitation_accepted",
    },
    env,
  );
}

export async function notifyInvitationCancelled(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.invitation_cancelled",
    },
    env,
  );
}

export async function notifyInvitationResent(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.invitation_resent",
    },
    env,
  );
}

export async function notifyPermissionUpdated(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.permission_updated",
    },
    env,
  );
}

export async function notifyAccessRevoked(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.access_revoked",
    },
    env,
  );
}

export async function notifyManageAccessApproved(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.manage_access_approved",
    },
    env,
  );
}

export async function notifyManageAccessDenied(
  payload: Omit<CaregiverNotificationPayload, "event">,
  env?: Env,
): Promise<void> {
  await sendCaregiverNotification(
    {
      ...payload,
      event: "caregiver.manage_access_denied",
    },
    env,
  );
}
