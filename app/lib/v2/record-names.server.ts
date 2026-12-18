import { z } from "zod";
import { type Actor, CareError } from "./care.server";

export const patientSession = `EXISTS(SELECT 1 FROM verified_case_sessions s
 WHERE s.case_id=care_documents.case_id AND s.scope='patient' AND s.actor=? AND s.session_id=?)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle c WHERE c.case_id=care_documents.case_id AND c.archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure e WHERE e.case_id=care_documents.case_id)`;

export function cleanName(value: string) {
  return (
    Array.from(
      (value.split(/[\\/]/).pop() ?? "")
        .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, "")
        .normalize("NFC")
        .trim(),
    )
      .slice(0, 255)
      .join("") || null
  );
}

const match = z.strictObject({
  name: z.string().min(1).max(512),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  size: z.number().int().positive().max(5242880),
});
// The patient submits a local digest and basename only. Never expose the
// stored digest to a browser or choose arbitrarily between duplicate copies.
export async function restoreName(
  db: D1Database,
  actor: Actor,
  caseId: string,
  raw: unknown,
) {
  const parsed = match.safeParse(raw);
  if (!parsed.success) throw new CareError(400);
  const { name, digest, size } = parsed.data;
  const filename = cleanName(name);
  if (!filename) throw new CareError(400);
  const row = await db
    .prepare(`UPDATE care_documents SET filename=coalesce(filename,?),byte_size=coalesce(byte_size,?)
 WHERE case_id=? AND digest=? AND (filename IS NULL OR filename=?)
 AND (SELECT count(*) FROM care_documents d WHERE d.case_id=care_documents.case_id AND d.digest=care_documents.digest)=1
 AND ${patientSession} RETURNING id`)
    .bind(filename, size, caseId, digest, filename, actor.id, actor.session)
    .first<{ id: string }>();
  if (!row) throw new CareError(404);
  return { id: row.id };
}
