import type { Env } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { sql } from "drizzle-orm";
import { type Database, db } from "~/lib/database/db.server";
import {
  caregiverRole,
  ownerId,
  ownerRole,
  taskPreferencesAllow,
} from "~/lib/services/task-mail.server";

// One relational write per page, not an invocation per task or recipient.
// Durable occurrence keys are the cursor: exclude existing receipts BEFORE
// LIMIT so a repeated tick advances even after the original hour was missed.
async function enqueueDue(database: Database, now: number, urgent: boolean) {
  const template = urgent ? "todo_due_urgent" : "todo_due_soon";
  const result = await database.run(sql`
    WITH due AS (
      SELECT t.id,t.due_date,t.patient_id FROM todo t
      WHERE t.deleted_at IS NULL AND t.completed=0 AND t."column"<>'done'
        AND t.due_date>${now + (urgent ? 0 : 3600)} AND t.due_date<=${now + (urgent ? 3600 : 86400)}
    ), recipients AS (
      SELECT t.*,u.id AS recipient,NULL AS grant_id FROM due t
        JOIN user p ON p.id=t.patient_id JOIN user u ON u.id=${ownerId}
        WHERE p.role='patient' AND p.banned=0 AND ${ownerRole}
      UNION ALL
      SELECT t.*,u.id AS recipient,g.id AS grant_id FROM due t
        JOIN user p ON p.id=t.patient_id JOIN patient_caregivers g ON g.patient_id=p.id
        JOIN user u ON g.caregiver_id=u.id
        WHERE p.role='patient' AND p.banned=0 AND ${caregiverRole}
          AND u.id IS NOT ${ownerId} AND g.status='accepted' AND g.deleted_at IS NULL AND g.revoked_at IS NULL
    ), occurrences AS (
      SELECT r.*,json_array('task-reminder',r.id,${template},
        strftime('%Y-%m-%dT%H:%M:%fZ',r.due_date,'unixepoch'),r.recipient) AS occurrence
      FROM recipients r
    )
    INSERT INTO email_notifications
       (id,recipient_user_id,"to",subject,template,data,priority,status,created_at,idempotency_key)
    SELECT lower(hex(randomblob(16))),u.id,u.email,'',${template},
      json_object('patientId',o.patient_id,'todoId',o.id,'dueAt',o.due_date,
         'grantId',o.grant_id,'language',u.preferredLanguage),
      ${urgent ? "high" : "normal"},'pending',${now},o.occurrence
    FROM occurrences o JOIN user u ON u.id=o.recipient
    LEFT JOIN notification_preferences prefs ON prefs.user_id=u.id
    WHERE u.banned=0 AND u.emailVerified=1 AND ${taskPreferencesAllow}
      AND NOT EXISTS(SELECT 1 FROM email_notifications e WHERE e.idempotency_key=o.occurrence)
    ORDER BY o.due_date,o.id,o.recipient LIMIT 25
    ON CONFLICT DO NOTHING`);
  return result.meta.changes;
}

export async function processTodoReminders(env?: Env) {
  const database = env ? getWorkerDb(env) : db;
  const now = Math.floor(Date.now() / 1000);
  // Advance full urgent pages in this wake instead of waiting out the last
  // hour. Limit the work per invocation and leave remaining due rows eligible.
  for (let page = 0; page < 8; page++) {
    if ((await enqueueDue(database, now, true)) < 25) break;
  }
  await enqueueDue(database, now, false);
}
