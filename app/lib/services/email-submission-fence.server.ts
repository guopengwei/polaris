import { sql } from "drizzle-orm";
import { emailNotifications } from "~/lib/database/schema";
import {
  caregiverRole,
  isTaskMail,
  ownerId,
  ownerRole,
  taskSubmissionFence,
} from "./task-mail.server";

type Receipt = typeof emailNotifications.$inferSelect;

function scope(row: Receipt, data: Record<string, unknown>, now: Date) {
  if (row.template === "message_received") {
    if (
      !row.recipientUserId ||
      typeof data.grantId !== "string" ||
      typeof data.threadId !== "string" ||
      typeof data.patientId !== "string" ||
      (data.senderRole !== "patient" && data.senderRole !== "caregiver") ||
      (data.frequency !== "immediate" &&
        data.frequency !== "daily" &&
        data.frequency !== "weekly") ||
      typeof data.digestTime !== "string"
    )
      return sql`0`;
    const recipient =
      data.senderRole === "patient"
        ? sql`u.id=g.caregiver_id AND ${caregiverRole}`
        : sql`u.id=${ownerId} AND ${ownerRole}`;
    return sql`EXISTS(SELECT 1 FROM message_threads t
      JOIN patient_caregivers g ON g.id=t.relationship_id AND g.caregiver_id=t.caregiver_id AND g.patient_id=t.patient_id
      JOIN user p ON p.id=g.patient_id JOIN user c ON c.id=g.caregiver_id JOIN user u ON u.id=${row.recipientUserId}
      LEFT JOIN notification_preferences prefs ON prefs.user_id=u.id
      WHERE t.id=${data.threadId} AND g.id=${data.grantId} AND g.patient_id=${data.patientId}
      AND g.status='accepted' AND g.revoked_at IS NULL AND g.deleted_at IS NULL AND p.role='patient'
      AND p.banned=0 AND c.banned=0 AND c.role IN ('caregiver_support','caregiver_family_doctor','caregiver_oncologist')
      AND (${recipient}) AND coalesce(prefs.frequency,'daily')=${data.frequency}
      AND (${data.frequency}='immediate' OR coalesce(prefs.digest_time,'09:00')=${data.digestTime})
      AND (prefs.user_id IS NULL OR (prefs.enabled=1 AND CASE WHEN json_valid(prefs.categories)
        THEN json_type(prefs.categories)='object' AND coalesce(json_extract(prefs.categories,'$.messages'),1)=1 ELSE 0 END)))`;
  }
  if (isTaskMail(row.template)) return taskSubmissionFence(row, data, now);
  if (
    row.template === "caregiver_invitation_sent" ||
    row.template === "caregiver_invitation_resent"
  ) {
    if (
      typeof data.patientId !== "string" ||
      typeof data.relationshipId !== "string"
    )
      return sql`0`;
    const seconds = Math.floor(now.getTime() / 1000);
    const guest = row.recipientUserId
      ? sql`0`
      : sql`EXISTS(
       SELECT 1 FROM caregiver_email_invitations i WHERE i.id=${data.relationshipId}
        AND i.patient_id=p.id AND i.email=${row.to} AND i.status='pending' AND i.expires_at>${seconds})`;
    return sql`EXISTS(SELECT 1 FROM user p WHERE p.id=${data.patientId} AND p.banned=0 AND
      (${guest} OR EXISTS(SELECT 1 FROM patient_caregivers g JOIN user u ON u.id=g.caregiver_id
        WHERE g.id=${data.relationshipId} AND g.patient_id=p.id AND g.status='pending'
          AND g.revoked_at IS NULL AND g.deleted_at IS NULL AND u.banned=0 AND u.emailVerified=1
          AND u.id=${row.recipientUserId} AND ${caregiverRole}
          AND u.email=${row.to} AND (g.invitation_expires_at IS NULL OR g.invitation_expires_at>${seconds}))))`;
  }
  if (row.template === "care_reminder") {
    if (
      typeof data.deliveryId !== "string" ||
      typeof data.patientId !== "string" ||
      !row.recipientUserId
    )
      return sql`0`;
    return sql`EXISTS(SELECT 1 FROM reminder_deliveries d JOIN reminder_schedules s ON s.id=d.schedule_id
      JOIN user p ON p.id=s.patient_id JOIN user u ON u.id=${ownerId}
      WHERE d.id=${data.deliveryId} AND d.patient_id=${data.patientId} AND d.patient_id=p.id
        AND d.channel='email' AND d.status IN ('pending','queued')
        AND s.active=1 AND p.banned=0 AND u.id=${row.recipientUserId} AND ${ownerRole}
        AND EXISTS(SELECT 1 FROM json_each(s.channels) WHERE value='email'))`;
  }
  return sql`1`;
}

// Check the destination and authority in the same write that consumes the
// lease. Unknown provider outcomes stay submitting, never re-enter pending.
export function emailSubmissionFence(
  row: Receipt,
  data: Record<string, unknown>,
  now: Date,
) {
  const current = row.recipientUserId
    ? sql`EXISTS(SELECT 1 FROM user u
    WHERE u.id=${row.recipientUserId} AND u.banned=0 AND u.emailVerified=1 AND u.email=${row.to})`
    : sql`1`;
  return sql`${emailNotifications.recipientUserId} IS ${row.recipientUserId}
    AND ${emailNotifications.to}=${row.to}
    AND ${emailNotifications.template}=${row.template}
    AND ${emailNotifications.data} IS ${row.data}
    AND (${current}) AND (${scope(row, data, now)})`;
}
