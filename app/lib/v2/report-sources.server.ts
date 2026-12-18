// Read-only qualification against local synthetic, explicitly shared sources.
// Possession of a snapshot ID grants no access to its other decisions.
import { z } from "zod";
import { type Actor, CareError } from "./care.server";
import { hash } from "./records.server";

const id = z.string().min(1).max(80);
const source = z.strictObject({
  assignment: id,
  decision: id,
  attestation: id,
  document: id,
  revision: z.number().int().positive(),
  reportDate: z.string().nullable().optional(),
  digest: z.string().regex(/^[0-9a-f]{64}$/),
  quote: z.string().min(1).max(2000),
});
type Source = z.infer<typeof source>;
export type BoardPackage = { pathology: Source; genomics: Source };
export async function boardDigest(input: BoardPackage) {
  const { pathology, genomics } = z
    .strictObject({ pathology: source, genomics: source })
    .parse(input);
  if (
    pathology.document === genomics.document ||
    pathology.decision === genomics.decision ||
    pathology.assignment === genomics.assignment ||
    !pathology.quote.trim() ||
    !genomics.quote.trim()
  )
    throw new CareError(409);
  // Zod builds objects in schema order. Include the role of each revision.
  return hash(
    new TextEncoder().encode(
      JSON.stringify(["board-fixture-v1", pathology, genomics]),
    ).buffer,
  );
}

export async function withReviewedSources<T>(
  db: D1Database,
  actor: Actor,
  caseId: string,
  assignments: readonly string[],
  qualify: (sources: Source[]) => Promise<T>,
) {
  const ids = [...assignments];
  if (!ids.length || ids.length > 12 || new Set(ids).size !== ids.length)
    throw new CareError(400);
  async function read() {
    const rows = await db
      .prepare(`SELECT a.id assignment,a.decision,a.attested attestation,d.document,d.revision,a.digest,a.quote,d.report_date reportDate
    FROM json_each(?) requested JOIN current_assignments a ON a.id=requested.value
    JOIN record_decisions d ON d.id=a.decision AND d.case_id=a.case_id
    JOIN session s ON s.userId=a.member JOIN user u ON u.id=s.userId
    WHERE a.case_id=? AND a.member=? AND s.id=? AND s.expiresAt>unixepoch() AND u.emailVerified=1
    AND a.inspected IS NOT NULL AND a.attested IS NOT NULL
    AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=a.case_id AND archived=1)
    ORDER BY requested.key`)
      .bind(JSON.stringify(ids), caseId, actor.id, actor.session)
      .all<Source>();
    if (rows.results.length !== ids.length) throw new CareError(404);
    return z.array(source).parse(rows.results);
  }
  const before = await read();
  const result = await qualify(structuredClone(before));
  if (JSON.stringify(before) !== JSON.stringify(await read()))
    throw new CareError(409);
  return result;
}
