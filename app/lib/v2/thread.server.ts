import { type Actor, CareError } from "./care.server";

// A verified session with no turns returns an empty history. Other readers
// cannot distinguish an empty thread from a populated one.
export async function readThread(db: D1Database, actor: Actor, caseId: string) {
  const { results } = await db
    .prepare(`SELECT t.id,t.language,t.text,t.reply,e.recorded FROM verified_case_sessions s
    LEFT JOIN companion_turns t ON t.case_id=s.case_id
    LEFT JOIN care_events e ON e.id=t.id AND e.actor=s.actor
    WHERE s.session_id=? AND s.actor=? AND s.case_id=? AND s.scope='patient'
    AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=s.case_id AND archived=1)
    ORDER BY t.revision DESC LIMIT 20`)
    .bind(actor.session, actor.id, caseId)
    .all<{
      id: string | null;
      language: "en" | "zh" | "ar" | null;
      text: string | null;
      reply: string | null;
      recorded: number | null;
    }>();
  if (!results.length) throw new CareError(404);
  const head = results[0]?.id ?? null;
  const turns = results
    .reverse()
    .flatMap(({ id, text, language, reply, recorded }) =>
      id && text && language && reply && recorded !== null
        ? [{ id, text, language, reply, recorded }]
        : [],
    );
  return { head, turns };
}
