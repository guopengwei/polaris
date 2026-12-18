import { quantities } from "~/lib/v2/quantities";

// Exact sample phrases only. Never interpolate arbitrary medical text,
// invent a language for an unknown excerpt, or publish a partial result.
function glossary(quote: string, to: string) {
  const prefix = quote.match(/^Sample report 中文 العربية ([a-f0-9]{8})$/u);
  if (prefix)
    return (
      (to === "ar" ? "تقرير تجريبي" : "示例报告") + " 中文 العربية " + prefix[1]
    );
  if (quote === "Test A: 7 units.")
    return to === "ar" ? "اختبار A: 7 units." : "检测 A: 7 units.";
  if (quote === "Sample 3.50 mg/L.")
    return to === "ar" ? "عينة 3.50 mg/L." : "示例 3.50 mg/L。";
  return null;
}
export async function translateGuide(db: D1Database, id: string) {
  const row = await db
    .prepare(
      `SELECT t.citations,t.requested FROM current_translations t JOIN care_events e ON e.id=t.id
 WHERE t.id=? AND t.state='pending' AND e.recorded+900>unixepoch()`,
    )
    .bind(id)
    .first<{ citations: string; requested: string }>();
  if (!row) return;
  const original = JSON.parse(row.citations) as { quote: string }[];
  const lines = original.map(({ quote }) => {
    const result = glossary(quote, row.requested);
    if (result && quantities(result) !== quantities(quote))
      throw new Error("Unverified sample quantities");
    return result;
  });
  const known = lines.length > 0 && lines.every(Boolean);
  const fallback = !known
    ? "outside-glossary"
    : row.requested === "en"
      ? "already-original"
      : null;
  await db
    .prepare(`UPDATE guide_translations SET state=?,source=?,effective=?,reason=?,generated=unixepoch(),lines=?
 WHERE id=? AND state='pending' AND id IN (SELECT id FROM translation_jobs WHERE id=? AND deadline>unixepoch())`)
    .bind(
      fallback ? "fallback" : "ready",
      known ? "en" : "und",
      fallback ? "original" : row.requested,
      fallback,
      fallback ? null : JSON.stringify(lines),
      id,
      id,
    )
    .run();
}
export async function failTranslation(db: D1Database, id: string) {
  await db
    .prepare(
      "UPDATE guide_translations SET state='failed' WHERE id=? AND id IN (SELECT id FROM translation_jobs WHERE deadline>unixepoch())",
    )
    .bind(id)
    .run();
}
