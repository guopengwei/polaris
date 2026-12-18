import { type Actor, CareError } from "./care.server";

// Track object writes before R2. An ambiguous put leaves its marker in place.
// A retention reviewer must reconcile it before the case can be verified.
export async function putCaseObject(
  db: D1Database,
  bucket: R2Bucket,
  caseId: string,
  key: string,
  bytes: Uint8Array,
) {
  if (!key.startsWith("cases/" + caseId + "/")) throw new CareError(400);
  const attempt = crypto.randomUUID();
  const row = await db
    .prepare(`INSERT INTO case_object_writes(id,case_id,object_key,started)
 SELECT ?,c.id,?,unixepoch() FROM care_cases c WHERE c.id=?
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=c.id AND archived=1)
 AND NOT EXISTS(SELECT 1 FROM case_erasure WHERE case_id=c.id) RETURNING id`)
    .bind(attempt, key, caseId)
    .first();
  if (!row) throw new CareError(404);
  // A conditional put may return null on replay. If its reply was lost,
  // reconcile against the immutable key before handing out a pointer.
  let completed = false;
  let verified = false;
  try {
    try {
      await bucket.put(key, bytes, { onlyIf: { etagDoesNotMatch: "*" } });
      completed = true;
    } catch {
      // Unknown outcome. Keep the write fence unless the bytes match.
    }
    const object = await bucket.get(key);
    if (!object) throw new CareError(503);
    const stored = new Uint8Array(await object.arrayBuffer());
    if (
      stored.length !== bytes.length ||
      !stored.every((byte, i) => byte === bytes[i])
    )
      throw new CareError(503);
    verified = true;
  } finally {
    if (completed || verified)
      await db
        .prepare("DELETE FROM case_object_writes WHERE id=?")
        .bind(attempt)
        .run();
  }
}

// Used in the offline synthetic rehearsal only. There is no route, cron,
// provider or operator command that clears a retention hold.
export async function requestErasure(
  db: D1Database,
  actor: Actor,
  caseId: string,
) {
  const row = await db
    .prepare(`INSERT INTO case_erasure(case_id,actor,state,requested)
 SELECT case_id,actor,'held',unixepoch() FROM verified_case_sessions WHERE actor=? AND session_id=? AND case_id=? AND scope='patient'
 RETURNING case_id`)
    .bind(actor.id, actor.session, caseId)
    .first();
  if (!row) throw new CareError(404);
}
type Erasure = {
  state: string;
  actor: string;
  requested: number;
  verified: number | null;
  manifest_version: number;
  verified_objects: number | null;
  manifest_digest: string | null;
};

function receipt(db: D1Database, caseId: string) {
  return db
    .prepare("SELECT * FROM case_erasure WHERE case_id=?")
    .bind(caseId)
    .first<Erasure>();
}

// Chain stable pages of 100 ordered keys and removal times. Never read
// the files themselves or include patient text in this proof.
async function removalProof(db: D1Database, caseId: string, row: Erasure) {
  let digest = "polaris-erasure-v1";
  let count = 0;
  let cursor = "";
  for (;;) {
    const { results } = await db
      .prepare(
        "SELECT object_key,removed FROM erasure_manifest WHERE case_id=? AND object_key>? ORDER BY object_key LIMIT 100",
      )
      .bind(caseId, cursor)
      .all<{ object_key: string; removed: number | null }>();
    for (const entry of results) {
      if (
        !entry.object_key.startsWith("cases/" + caseId + "/") ||
        entry.removed === null ||
        entry.removed < row.requested ||
        (row.verified !== null && entry.removed > row.verified)
      )
        return null;
      cursor = entry.object_key;
    }
    count += results.length;
    const bytes = new TextEncoder().encode(
      JSON.stringify([
        digest,
        caseId,
        row.actor,
        row.requested,
        row.manifest_version,
        results.map((r) => [r.object_key, r.removed]),
      ]),
    );
    digest = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (b) => b.toString(16).padStart(2, "0"),
    ).join("");
    if (results.length < 100) return { count, digest };
  }
}

// Read-only. A restored object or a legacy completion without a seal needs
// review. Never delete restored bytes under the old retention decision.
export async function checkErasure(
  db: D1Database,
  bucket: R2Bucket,
  caseId: string,
) {
  const row = await receipt(db, caseId);
  if (
    row?.state !== "verified" ||
    !row.verified ||
    row.verified < row.requested ||
    !row.manifest_digest
  )
    return false;
  if (
    !(await db
      .prepare(`SELECT 1 FROM care_cases c WHERE c.id=? AND c.patient=?
     AND NOT EXISTS(SELECT 1 FROM erased_case_residue WHERE case_id=c.id)`)
      .bind(caseId, row.actor)
      .first())
  )
    return false;
  const proof = await removalProof(db, caseId, row);
  if (
    !proof ||
    proof.digest !== row.manifest_digest ||
    proof.count !== row.verified_objects
  )
    return false;
  const list = await bucket.list({ prefix: "cases/" + caseId + "/", limit: 1 });
  return !list.truncated && list.objects.length === 0;
}

export async function reconcileErasure(
  db: D1Database,
  bucket: R2Bucket,
  caseId: string,
) {
  const row = await receipt(db, caseId);
  if (!row) throw new CareError(404);
  if (row.state === "verified")
    return (await checkErasure(db, bucket, caseId)) ? "verified" : "mismatch";
  if (row.state !== "cleared") return row.state;
  if (
    await db
      .prepare(`SELECT 1 FROM case_object_writes WHERE case_id=?
 UNION ALL SELECT 1 FROM notification_intents n JOIN care_escalations e ON e.id=n.id WHERE e.case_id=? AND n.state='sending'`)
      .bind(caseId, caseId)
      .first()
  )
    return "in-flight";
  const prefix = "cases/" + caseId + "/";
  // Always list from the beginning. Deleting the verified page first avoids
  // skipping unregistered objects left behind by a lost commit or old release.
  const list = await bucket.list({ prefix, limit: 20 });
  for (const { key } of list.objects) {
    if (!key.startsWith(prefix)) throw new CareError(409);
    await db
      .prepare(`INSERT INTO erasure_manifest(case_id,object_key)
 SELECT case_id,? FROM case_erasure WHERE case_id=? AND state='cleared'
 ON CONFLICT(object_key) DO UPDATE SET removed=NULL WHERE case_id=excluded.case_id AND removed IS NOT NULL`)
      .bind(key, caseId)
      .run();
  }
  const pending = await db
    .prepare(
      "SELECT object_key FROM erasure_manifest WHERE case_id=? AND removed IS NULL ORDER BY object_key LIMIT 20",
    )
    .bind(caseId)
    .all<{ object_key: string }>();
  for (const { object_key: key } of pending.results) {
    if (!key.startsWith(prefix)) throw new CareError(409);
    if (
      !(await db
        .prepare(
          "SELECT 1 FROM case_erasure WHERE case_id=? AND state='cleared'",
        )
        .bind(caseId)
        .first())
    )
      return "held";
    await bucket.delete(key);
    if (await bucket.head(key)) return "pending";
    await db
      .prepare(
        "UPDATE erasure_manifest SET removed=unixepoch() WHERE case_id=? AND object_key=? AND removed IS NULL",
      )
      .bind(caseId, key)
      .run();
  }
  if (list.truncated || list.objects.length || pending.results.length)
    return "pending";
  // A competing scan can add or reopen an entry while we hash the
  // manifest. Never attach an old proof to a newer revision.
  const proof = await removalProof(db, caseId, row);
  if (!proof) return "pending";
  const done = await db
    .prepare(`UPDATE case_erasure SET state='verified',verified=unixepoch(),verified_objects=?,manifest_digest=?
    WHERE case_id=? AND state='cleared' AND manifest_version=? RETURNING state`)
    .bind(proof.count, proof.digest, caseId, row.manifest_version)
    .first();
  if (!done) return "pending";
  return (await checkErasure(db, bucket, caseId)) ? "verified" : "mismatch";
}
