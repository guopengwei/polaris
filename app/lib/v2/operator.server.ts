import { type Actor, CareError } from "./care.server";
import { hash } from "./records.server";

export async function canRecover(db: D1Database, actor: Actor) {
  return !!(await db
    .prepare("SELECT 1 FROM operator_sessions WHERE actor=? AND session_id=?")
    .bind(actor.id, actor.session)
    .first());
}

export async function recoveryQueue(db: D1Database, actor: Actor) {
  if (!(await canRecover(db, actor))) throw new CareError(403);
  return (
    await db
      .prepare(`SELECT q.id ticket,q.expires FROM pending_operator_recoveries q
 JOIN operator_sessions s ON s.actor=q.operator WHERE s.actor=? AND s.session_id=?
 ORDER BY q.expires,q.id LIMIT 25`)
      .bind(actor.id, actor.session)
      .all<{ ticket: string; expires: number }>()
  ).results;
}

// This ID is only for dispatch on the server. It never crosses the HTTP
// boundary. Recover an uncertain write from the operator's own receipt.
export async function retryForPatient(
  db: D1Database,
  actor: Actor,
  ticket: string,
  start: (id: string) => void,
) {
  if (!(await canRecover(db, actor))) throw new CareError(403);
  if (!/^[a-f0-9-]{36}$/.test(ticket)) throw new CareError(400);
  const digest = await hash(new TextEncoder().encode(ticket).buffer);
  const id = crypto.randomUUID();
  try {
    await db
      .prepare(
        "INSERT INTO operator_retry(id,actor,session_id,ticket,digest) VALUES(?,?,?,?,?)",
      )
      .bind(id, actor.id, actor.session, ticket, digest)
      .run();
  } catch (error) {
    const receipt = await db
      .prepare(`SELECT a.id FROM recovery_actions a JOIN recovery_requests q ON a.ticket=q.id
     JOIN care_events e ON e.id=a.id AND e.kind='recover' AND e.actor=q.operator
     JOIN operator_sessions s ON s.actor=q.operator
     JOIN ai_runs r ON r.id=e.id AND r.case_id=q.case_id
     LEFT JOIN case_lifecycle l ON l.case_id=q.case_id
     WHERE q.id=? AND s.actor=? AND s.session_id=? AND e.digest=?
     AND coalesce(l.revision,0)=q.revision AND coalesce(l.archived,0)=0
     AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=q.case_id)`)
      .bind(ticket, actor.id, actor.session, digest)
      .first<string>("id");
    if (receipt) return receipt;
    if (/access_lost/.test(String(error))) throw new CareError(403);
    if (/stale_case|UNIQUE constraint/.test(String(error)))
      throw new CareError(404);
    throw new CareError(503);
  }
  // Only the winning insert dispatches. Scheduled repair owns any lost
  // start, so an old receipt cannot relaunch a completed Workflow.
  start(id);
  return id;
}
