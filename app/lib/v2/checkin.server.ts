import { type Actor, CareError } from "./care.server";

// A missing receipt means unconfirmed. Never replay the write to answer a
// status request. Expose only enough to find the entry in the patient's log.
export async function checkInReceipt(
  db: D1Database,
  actor: Actor,
  caseId: string,
  key: string,
) {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(key)) throw new CareError(400);
  const row = await db
    .prepare(`SELECT r.id,r.alerted FROM verified_case_sessions s
 LEFT JOIN care_events e ON e.case_id=s.case_id AND e.actor=s.actor AND e.request_key=?
 AND e.kind IN ('checkin','team_report')
 LEFT JOIN symptom_checkins n ON n.id=e.id AND n.case_id=s.case_id AND n.recorder=s.actor
 LEFT JOIN safety_receipts r ON r.id=n.id AND r.case_id=n.case_id
 WHERE s.case_id=? AND s.actor=? AND s.session_id=? AND s.scope='patient'
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle l WHERE l.case_id=s.case_id AND l.archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=s.case_id)`)
    .bind(key, caseId, actor.id, actor.session)
    .first<{ id: string | null; alerted: number | null }>();
  if (!row) throw new CareError(404);
  return row.id ? { id: row.id, shared: row.alerted === 1 } : null;
}
