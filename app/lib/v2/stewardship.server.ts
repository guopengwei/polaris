import type { Actor } from "./care.server";

type Term = { id: string; grant: string; name: string; expires: number };

export async function patientTerms(
  db: D1Database,
  caseId: string,
  patient: boolean,
) {
  if (!patient) return { active: null, pending: null };
  const rows = await db
    .prepare(`SELECT id,grant_id AS "grant",name,expires,1 AS active FROM active_stewards WHERE case_id=?
    UNION ALL SELECT id,grant_id,name,expires,0 FROM pending_stewards WHERE case_id=?`)
    .bind(caseId, caseId)
    .all<Term & { active: number }>();
  return {
    active: rows.results.find((t) => t.active === 1) ?? null,
    pending: rows.results.find((t) => t.active === 0) ?? null,
  };
}

export async function authorityInbox(db: D1Database, actor: Actor) {
  if (actor.id !== "registrar") return [];
  const rows = await db
    .prepare(`SELECT t.id,t.case_id AS caseId,c.name AS patient,t.name,t.expires FROM pending_stewards t
    JOIN care_cases p ON p.id=t.case_id JOIN user c ON c.id=p.patient
    JOIN session s ON s.id=? JOIN user r ON r.id=s.userId WHERE r.id='registrar'
    AND r.email='registrar@example.test' AND r.emailVerified=1 AND s.expiresAt>unixepoch()`)
    .bind(actor.session)
    .all<{
      id: string;
      caseId: string;
      patient: string;
      name: string;
      expires: number;
    }>();
  return rows.results;
}
