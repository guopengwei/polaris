import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { parseInternationalDate } from "../../app/lib/clinical/international-date-parser.ts";
import {
  fixtureRows,
  sourceCalendar,
  sourceDates,
} from "../../app/lib/v2/evidence.ts";

// Equal text can occur in different sections. Recompute the request digest
// and compare each snapshot copy as well as checking the literal substring.
export async function verifyReviewLocations(db) {
  const check = (ok) => {
    if (!ok) throw new Error("Invalid review location history");
  };
  const counts = { legacy: 0, unique: 0, selected: 0 };
  const rows = (
    await db
      .prepare(`SELECT r.id,r.document,r.revision,r.details,r.report_date AS date,r.quote,d.extracted,e.digest
 FROM record_decisions r JOIN care_documents d ON r.document=d.id AND d.case_id=r.case_id
 JOIN care_events e ON e.id=r.id AND e.case_id=r.case_id WHERE e.kind='review'`)
      .all()
  ).results;
  for (const row of rows) {
    const d = JSON.parse(row.details);
    if (!d?.locator) counts.legacy++;
    if (!d) continue;
    const { start, end, originalDate, dateStart, locator } = d;
    const { document, quote, date, extracted } = row;
    check(
      Number.isInteger(start) &&
        start >= 0 &&
        end === start + Array.from(quote).length &&
        Array.from(extracted).slice(start, end).join("") === quote,
    );
    if (!locator && !d.calendar) continue;
    if (locator === "selected") counts.selected++;
    else {
      check(!locator || locator === "unique");
      const first = extracted.indexOf(quote);
      check(
        first >= 0 && Array.from(extracted.slice(0, first)).length === start,
      );
      if (locator) {
        check(extracted.indexOf(quote, first + 1) === -1);
        counts.unique++;
      }
    }
    const facts = fixtureRows(quote);
    check(
      parseInternationalDate(originalDate) === date &&
        d.calendar === sourceCalendar(originalDate),
    );
    check(
      isDeepStrictEqual(
        d.rows,
        facts.map((f) => ({ ...f, calendar: sourceCalendar(f.dateText) })),
      ),
    );
    if (dateStart != null)
      check(
        sourceDates(extracted).some(
          (t) =>
            t.start === dateStart &&
            t.original === originalDate &&
            t.iso === date,
        ),
      );
    const command = {
      kind: "review",
      document,
      revision: row.revision - 1,
      date,
      ...(dateStart != null ? { dateStart } : {}),
      quote,
      ...(locator === "selected" ? { quoteStart: start } : {}),
      originalDate,
      rows: facts,
    };
    check(
      createHash("sha256").update(JSON.stringify(command)).digest("hex") ===
        row.digest,
    );
  }
  const mismatch = await db
    .prepare(`SELECT 1 FROM patient_snapshots s
 JOIN json_each(s.manifest,'$.accepted') a
 LEFT JOIN record_decisions r ON r.id=a.value->>'decision' AND r.case_id=s.case_id
 LEFT JOIN care_documents d ON d.id=r.document AND d.case_id=s.case_id
 WHERE r.id IS NULL OR r.document IS NOT (a.value->>'document') OR d.digest IS NOT (a.value->>'digest')
 OR r.revision IS NOT (a.value->>'revision') OR r.report_date IS NOT (a.value->>'date')
 OR (a.value->>'authority') IS NOT CASE WHEN r.details->>'automatic'=1 AND EXISTS(SELECT 1 FROM care_events e WHERE e.id=r.id AND e.case_id=r.case_id AND e.kind='automatic') THEN 'automatic' WHEN EXISTS(SELECT 1 FROM helper_events h WHERE h.id=r.id AND h.case_id=r.case_id) THEN 'helper' ELSE 'patient' END
 OR json(r.details) IS NOT json(a.value->>'details')
 OR NOT EXISTS(SELECT 1 FROM json_each(s.sources) j WHERE j.value=r.id)
 UNION ALL SELECT 1 FROM patient_snapshots s JOIN json_each(s.sources) j
 WHERE s.manifest IS NOT NULL AND NOT EXISTS(SELECT 1 FROM json_each(s.manifest,'$.accepted') a WHERE a.value->>'decision'=j.value)
 LIMIT 1`)
    .first();
  check(!mismatch);
  return counts;
}

// Withdrawn sources still belong to the audit. Rebuild each ordered list
// without relying on any viewer, rendering or current-access view.
export async function verifyGuideCitations(db) {
  const rows = (
    await db
      .prepare(`SELECT a.citations,r.state,p.sources,p.manifest IS NULL AND a.payload_key IS NULL legacy,
  (SELECT json_group_array(json_object('document',f.document,'decision',f.id,'date',f.report_date,'quote',f.quote,
  'helper',h.id IS NOT NULL) ORDER BY s.key) FROM json_each(p.sources) s
  JOIN record_decisions f ON f.id=s.value AND f.case_id=p.case_id
  JOIN care_events e ON e.id=f.id AND e.kind IN ('review','automatic') AND e.case_id=p.case_id
  LEFT JOIN helper_events h ON h.id=f.id AND h.case_id=p.case_id) expected
  FROM ai_artifacts a JOIN ai_runs r ON a.run=r.id JOIN patient_snapshots p ON p.id=r.snapshot AND p.case_id=r.case_id`)
      .all()
  ).results;
  let citations = 0;
  for (const row of rows) {
    const sources = JSON.parse(row.sources);
    const expected = JSON.parse(row.expected);
    const actual = JSON.parse(row.citations);
    if (row.legacy && Array.isArray(actual)) {
      for (const c of actual) c.helper ??= 0;
    }
    if (
      row.state !== "published" ||
      !sources.length ||
      sources.length !== new Set(sources).size ||
      expected.length !== sources.length ||
      !isDeepStrictEqual(actual, expected)
    )
      throw new Error("Invalid guide citations");
    citations += expected.length;
  }
  return { guides: rows.length, citations };
}
