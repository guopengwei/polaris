import { sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import type { emailNotifications } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import { escapeHtml, sanitizeEmailTemplateUrl } from "./email-template-safety";

export function isTaskMail(template: string) {
  return (
    template === "todo_created" ||
    template === "todo_due_soon" ||
    template === "todo_due_urgent"
  );
}

// A reminder links to an authenticated workspace, not to a specific patient.
// Never render prior drafts, titles, names, URLs, notes or free text from the queue.
export function renderTaskNotice(
  template: string,
  language: LanguageCode,
  baseUrl?: string,
) {
  const copy = getMergedDictionary(language).emails.taskReminder;
  const subject = (
    template === "todo_created"
      ? copy.created
      : template === "todo_due_urgent"
        ? copy.dueUrgent
        : copy.dueSoon
  ).heading;
  const url = sanitizeEmailTemplateUrl(
    `${baseUrl ?? "https://polaris.dpath.ai"}/dashboard`,
  );
  return {
    subject,
    htmlBody: `<h2>${escapeHtml(subject)}</h2><p><a href="${escapeHtml(url)}">${escapeHtml(copy.common.cta)}</a></p>`,
    textBody: `${subject}\n\n${copy.common.cta}: ${url}`,
  };
}

export const taskPreferencesAllow = sql`(prefs.user_id IS NULL OR (
  prefs.enabled=1 AND prefs.frequency <> 'never'
  AND CASE WHEN json_valid(prefs.categories)
    THEN json_type(prefs.categories)='object' AND coalesce(json_extract(prefs.categories,'$.tasks'),1)=1
    ELSE 0 END
))`;

// Use the same owner policy in the producer and the submission statement.
export const ownerId = sql`CASE WHEN p.is_proxy=1 THEN p.proxy_owner_id ELSE p.id END`;
export const caregiverRole = sql`u.role IN ('caregiver_support','caregiver_family_doctor','caregiver_oncologist')`;
export const ownerRole = sql`((p.is_proxy=0 AND u.role='patient') OR (p.is_proxy=1 AND ${caregiverRole}))`;

export async function queueCreatedTask(patientId: string, todoId: string) {
  await db.run(sql`INSERT INTO email_notifications
    (id,recipient_user_id,"to",subject,template,data,status,created_at)
    SELECT ${crypto.randomUUID()},u.id,u.email,'','todo_created',
       json_object('patientId',p.id,'todoId',t.id,'language',u.preferredLanguage),
       'pending',unixepoch()
    FROM todo t JOIN user p ON p.id=t.patient_id JOIN user u ON u.id=${ownerId}
    LEFT JOIN notification_preferences prefs ON prefs.user_id=u.id
    WHERE t.id=${todoId} AND p.id=${patientId} AND t.deleted_at IS NULL AND t.completed=0
      AND p.banned=0 AND p.role='patient' AND u.banned=0 AND u.emailVerified=1
      AND ${ownerRole} AND ${taskPreferencesAllow}`);
}

export function taskSubmissionFence(
  row: typeof emailNotifications.$inferSelect,
  data: Record<string, unknown>,
  now: Date,
) {
  if (
    !row.recipientUserId ||
    typeof data.patientId !== "string" ||
    typeof data.todoId !== "string"
  )
    return sql`0`;
  const created = row.template === "todo_created";
  if (
    !created &&
    (typeof data.dueAt !== "number" || !Number.isSafeInteger(data.dueAt))
  )
    return sql`0`;
  const time = Math.floor(now.getTime() / 1000);
  const scope =
    typeof data.grantId === "string" && !created
      ? sql`${caregiverRole} AND EXISTS(SELECT 1 FROM patient_caregivers g
        WHERE g.id=${data.grantId} AND g.patient_id=p.id AND g.caregiver_id=u.id
          AND g.status='accepted' AND g.revoked_at IS NULL AND g.deleted_at IS NULL)`
      : sql`u.id=${ownerId} AND ${ownerRole}`;
  const due = created
    ? sql`1`
    : sql`t.due_date=${data.dueAt}
    AND t.due_date>${time + (row.template === "todo_due_soon" ? 3600 : 0)}
    AND t.due_date<=${time + (row.template === "todo_due_soon" ? 86400 : 3600)}`;
  return sql`EXISTS(SELECT 1 FROM todo t JOIN user p ON p.id=t.patient_id
    JOIN user u ON u.id=${row.recipientUserId}
    LEFT JOIN notification_preferences prefs ON prefs.user_id=u.id
    WHERE t.id=${data.todoId} AND t.patient_id=${data.patientId} AND t.completed=0
      AND t.deleted_at IS NULL AND t."column"<>'done' AND p.banned=0 AND p.role='patient'
      AND (${scope}) AND (${due}) AND ${taskPreferencesAllow})`;
}
