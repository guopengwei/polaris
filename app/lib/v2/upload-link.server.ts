import { type Actor, CareError, mutate } from "./care.server";
import { hash, storeOriginal } from "./records.server";

const tokenDigest = (token: string) =>
  hash(new TextEncoder().encode(token).buffer);
export async function issueLink(db: D1Database, actor: Actor, caseId: string) {
  const token = crypto.randomUUID() + crypto.randomUUID();
  const { id } = await mutate(db, actor, caseId, crypto.randomUUID(), {
    kind: "issueLink",
    digest: await tokenDigest(token),
  });
  return { token, id };
}
export async function submitLink(
  db: D1Database,
  storage: R2Bucket,
  token: string,
  file: File,
  reference: string,
) {
  if (!/^[a-f0-9-]{72}$/.test(token)) throw new CareError(404);
  const proof = await tokenDigest(token);
  const link = await db
    .prepare(`UPDATE upload_links SET attempts=attempts+1 WHERE id=? AND digest=? AND attempts<3 AND revoked IS NULL
 AND expires>unixepoch() AND document IS NULL RETURNING id,case_id`)
    .bind(reference, proof)
    .first<{ id: string; case_id: string }>();
  if (!link) throw new CareError(404);
  const id = crypto.randomUUID();
  const source = await storeOriginal(db, storage, link.case_id, id, file);
  try {
    await db
      .prepare(
        "INSERT INTO care_command(id,case_id,actor,request_key,kind,digest,input) VALUES(?,?,?,?,'external_upload',?,?)",
      )
      .bind(
        id,
        link.case_id,
        proof,
        link.id,
        source.digest,
        JSON.stringify(source),
      )
      .run();
  } catch (error) {
    if (/stale_link|stale_case/.test(String(error))) {
      if (
        !(await db
          .prepare("SELECT 1 FROM case_erasure WHERE case_id=?")
          .bind(link.case_id)
          .first())
      )
        await storage.delete(source.objectKey);
      throw new CareError(404);
    }
    // A lost reply can hide a successful commit. Keep the original until reconciled.
    if (
      !(await db
        .prepare("SELECT 1 FROM upload_links WHERE id=? AND document=?")
        .bind(link.id, id)
        .first())
    )
      throw new CareError(503);
  }
  return { id };
}
