import type { Actor } from "./care.server";

export type WorkItem = {
  patient: string;
  caseId: string;
  target: string;
  action: "claim" | "accepted" | "inspect" | "attest" | "review" | "recover";
  waitMinutes: number;
};

// These items have no clinical priority. Do not select source content, task
// text or private case history. Time starts at sharing or explicit delegation.
export async function assignedWork(db: D1Database, actor: Actor, offset = 0) {
  const work = await db
    .prepare(`WITH access AS (
    SELECT case_id,grant_id,scope FROM verified_case_sessions
    WHERE session_id=? AND actor=? AND grant_id IS NOT NULL
  ), visible(case_id, event, target, action) AS (
    SELECT a.case_id,t.id,t.id,iif(t.assignee IS NULL,'claim','accepted')
    FROM access a JOIN task_readers m ON m.grant_id=a.grant_id AND m.case_id=a.case_id
    JOIN current_tasks t ON t.id=m.task AND t.case_id=a.case_id
    WHERE a.scope IN ('coordinate','navigator') AND (t.assignee IS NULL OR t.assignee=a.grant_id)
    AND NOT EXISTS(SELECT 1 FROM task_outcomes WHERE task=t.id AND finished=1)
    UNION ALL
    SELECT a.case_id,r.id,r.id,iif(r.inspected IS NULL,'inspect','attest')
    FROM access a JOIN current_assignments r ON r.grant_id=a.grant_id AND r.case_id=a.case_id
    WHERE a.scope='physician' AND r.attested IS NULL
    UNION ALL
    SELECT a.case_id,d.id,d.target,iif(d.kind='assignReview','review','recover')
    FROM access a JOIN current_delegations d ON d.grant_id=a.grant_id AND d.case_id=a.case_id
    WHERE a.scope='manage'
  )
  SELECT u.name patient,v.case_id caseId,v.target,v.action,max(0,(unixepoch()-e.recorded)/60) waitMinutes
  FROM visible v JOIN care_events e ON e.id=v.event AND e.case_id=v.case_id
  JOIN care_cases c ON c.id=v.case_id JOIN user u ON u.id=c.patient
  ORDER BY e.recorded,e.rowid LIMIT ? OFFSET ?`)
    .bind(actor.session, actor.id, pageSize + 1, offset)
    .all<WorkItem>();
  return work.results;
}

// Fetch one extra authorized row to detect the next page without a count.
export const pageSize = 25;
export function readPage(value: string | null) {
  const page = Number(value);
  return Number.isSafeInteger(page) &&
    page > 0 &&
    Number.isSafeInteger((page - 1) * pageSize)
    ? page
    : 1;
}
export function workPage<T>(items: T[], page: number) {
  return {
    items: items.slice(0, pageSize),
    page,
    more: items.length > pageSize,
  };
}
