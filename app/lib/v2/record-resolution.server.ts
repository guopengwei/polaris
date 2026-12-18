import type { Actor } from "./care.server";
import { fixtureRows, sourceDates } from "./evidence";
import { selectRecordDate } from "./record-dates.server";
import type { PhotoIndex } from "./record-library";
import { patientSession } from "./record-names.server";

// Select a contiguous span. Never stitch separate findings into a quote.
export function automaticExcerpt(text: string, index: PhotoIndex | null) {
  const date = selectRecordDate(text, sourceDates(text), index?.reportDate);
  if (!date || !text.trim() || text.includes("\0")) return;
  const findings = index?.findings.filter((f) => f && text.includes(f)) ?? [];
  const first = findings[0];
  let quote = first ?? text.trim();
  if (first) {
    const at = text.indexOf(first);
    for (const next of findings.slice(1)) {
      const pos = text.indexOf(next, at + quote.length);
      if (pos < 0 || pos - at + next.length > 2000) continue;
      if (text.slice(at + quote.length, pos).trim()) break;
      quote = text.slice(at, pos + next.length);
    }
  }
  if (quote.length > 2000) {
    const line = quote.lastIndexOf("\n", 2000);
    quote = quote.slice(0, line > 0 ? line : 2000).trimEnd();
    if (/[\uD800-\uDBFF]$/u.test(quote)) quote = quote.slice(0, -1);
  }
  if (!quote) return;
  const start = Array.from(text.slice(0, text.indexOf(quote))).length;
  const token = date.token;
  return {
    quote,
    date: token.iso,
    details: {
      automatic: true,
      dateKind: date.kind,
      locator: "selected",
      start,
      end: start + Array.from(quote).length,
      originalDate: token.original,
      calendar: token.calendar,
      dateStart: token.start,
      dateEnd: token.start + Array.from(token.original).length,
      rows: fixtureRows(quote),
    },
  };
}

// The ingestion workflow can publish the patient's own native uploads.
// Explicit photo processing and recovery are bound to a live patient session.
export async function resolveRecord(
  db: D1Database,
  id: string,
  patient?: { actor: Actor; caseId: string },
) {
  const guard = patient
    ? `case_id=? AND ${patientSession}`
    : `mime IN ('text/plain','application/pdf')
 AND EXISTS(SELECT 1 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 WHERE e.id=care_documents.id AND e.case_id=care_documents.case_id AND e.kind='upload' AND e.actor=c.patient)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=care_documents.case_id AND archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=care_documents.case_id)`;
  const eligible = `id=? AND status='review' AND extracted IS NOT NULL AND extraction_key IS NOT NULL AND ${guard}`;
  const args = patient
    ? [id, patient.caseId, patient.actor.id, patient.actor.session]
    : [id];
  const source = await db
    .prepare(
      `SELECT revision,extraction_digest,extracted,photo_index FROM care_documents WHERE ${eligible}`,
    )
    .bind(...args)
    .first<{
      revision: number;
      extraction_digest: string;
      extracted: string;
      photo_index: string | null;
    }>();
  if (!source) return;
  const choice = automaticExcerpt(
    source.extracted,
    source.photo_index ? JSON.parse(source.photo_index) : null,
  );
  if (!choice) return;
  await db
    .prepare(`INSERT INTO automatic_record(id,case_id,document,revision,report_date,quote,details)
 SELECT ?,case_id,id,revision+1,?,?,? FROM care_documents WHERE ${eligible} AND revision=? AND extraction_digest=?`)
    .bind(
      crypto.randomUUID(),
      choice.date,
      choice.quote,
      JSON.stringify(choice.details),
      ...args,
      source.revision,
      source.extraction_digest,
    )
    .run();
}
