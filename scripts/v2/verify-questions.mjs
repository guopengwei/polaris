import { createHash } from "node:crypto";

// Replay revisions in event order, including audiences whose grants have
// since expired. A later "asked" decision cannot invalidate an older copy.
export async function verifyQuestions(all) {
  const events =
    await all(`SELECT e.id,e.case_id,e.kind,e.digest,e.actor=c.patient authorized,
    p.entry,p.replaces,q.question,u.body,u.parent,
    (SELECT json_group_array(a.grant_id) FROM circle_audience a
      WHERE a.post=e.id AND a.case_id=e.case_id) audience
    FROM care_events e JOIN care_cases c ON c.id=e.case_id
    LEFT JOIN plan_entries p ON p.id=e.id AND p.case_id=e.case_id
    LEFT JOIN question_copies q ON q.post=e.id AND q.case_id=e.case_id
    LEFT JOIN circle_updates u ON u.id=e.id AND u.case_id=e.case_id
    WHERE (e.kind IN ('question','shareQuestion') OR q.post IS NOT NULL OR p.entry->>'kind'='question')
    AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')
    ORDER BY e.rowid`);
  let questions = 0;
  let revisions = 0;
  let copies = 0;
  for (const history of Map.groupBy(events, (row) => row.case_id).values()) {
    const active = new Map();
    for (const row of history) {
      const valid = (condition) => {
        if (!condition) throw new Error("Question history verification failed");
      };
      valid(row.authorized);
      let input;
      if (row.kind === "question") {
        input = JSON.parse(row.entry);
        valid(
          input?.kind === "question" &&
            typeof input.text === "string" &&
            !row.question &&
            row.body === null,
        );
        valid(row.replaces === (input.replaces ?? null));
        if (row.replaces) {
          const previous = active.get(row.replaces);
          valid(
            previous &&
              previous.text === input.text &&
              input.asked === !previous.asked,
          );
          active.delete(row.replaces);
          revisions++;
        } else {
          valid(input.asked === undefined);
          questions++;
        }
        active.set(row.id, input);
      } else {
        const source = active.get(row.question);
        const recipients = JSON.parse(row.audience).sort();
        valid(
          row.kind === "shareQuestion" &&
            source &&
            !source.asked &&
            source.text === row.body &&
            row.parent === null &&
            row.entry === null &&
            recipients.length &&
            recipients.length <= 12,
        );
        input = {
          kind: "shareQuestion",
          question: row.question,
          reviewed: true,
          confirmed: true,
          text: row.body,
          recipients,
        };
        copies++;
      }
      valid(
        createHash("sha256").update(JSON.stringify(input)).digest("hex") ===
          row.digest,
      );
    }
  }
  return { questions, revisions, copies };
}
