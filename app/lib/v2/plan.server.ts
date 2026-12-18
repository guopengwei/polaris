import type { Access, Actor } from "./care.server";
import { planEntry } from "./commands";

// Join selected IDs through the live source assignment. New context rows,
// later report revisions and future grants cannot expand a past selection.
export async function readPlan(
  db: D1Database,
  caseId: string,
  actor: Actor,
  access: Access,
) {
  const rows = await db
    .prepare(`WITH shared AS (
 SELECT DISTINCT h.value entry,a.member,reader.name
 FROM current_assignments a JOIN user reader ON reader.id=a.member AND reader.emailVerified=1
 JOIN json_each(a.brief,'$.history') h
 WHERE a.case_id=? AND (?='patient' OR (a.grant_id=? AND a.credential=? AND a.member=?))
 ORDER BY reader.name,a.member
 )
 SELECT p.id,p.entry,e.recorded,u.name author,s.post summary,
 CASE WHEN ?='patient' AND e.kind='context' THEN
 (SELECT group_concat(name,', ') FROM shared WHERE entry=p.id) END sharedWith
 FROM plan_entries p JOIN care_events e ON e.id=p.id AND e.case_id=p.case_id JOIN user u ON u.id=e.actor
 LEFT JOIN visit_shares s ON s.visit=p.id AND s.case_id=p.case_id
 WHERE p.case_id=? AND ((?='patient' AND (e.actor=? OR e.kind='proxyVisit'))
 OR (?='coordinate' AND e.actor=? AND e.kind='pulse')
 OR (?='physician' AND e.actor=? AND e.kind='context' AND p.id IN (SELECT entry FROM shared)))
 ORDER BY CASE WHEN ?='physician' THEN p.entry->>'date' END DESC,p.rowid DESC`)
    .bind(
      caseId,
      access.scope,
      access.grant,
      access.credential,
      actor.id,
      access.scope,
      caseId,
      access.scope,
      actor.id,
      access.scope,
      actor.id,
      access.scope,
      access.patientId,
      access.scope,
    )
    .all<{
      id: string;
      entry: string;
      author: string;
      recorded: number;
      summary: string | null;
      sharedWith: string | null;
    }>();
  return rows.results.map((row) => ({
    ...row,
    entry: planEntry.parse(JSON.parse(row.entry)),
  }));
}
