import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { runGuide } from "../../app/lib/v2/analysis.server.ts";
import {
  checkErasure,
  putCaseObject,
  reconcileErasure,
  requestErasure,
} from "../../app/lib/v2/erasure.server.ts";
import { completeIngestion } from "../../app/lib/v2/records.server.ts";
import { verifyKeepsakes } from "./verify-circle.mjs";
import { verifyGuideLedger } from "./verify-guide-ledger.mjs";
import { verifyGuideShares } from "./verify-guide-shares.mjs";
import { verifyPaymentLedger } from "./verify-payment-ledger.mjs";
import { verifyTaskHistory } from "./verify-task-history.mjs";

export async function verifyErasureHistory({ DB, R2 }) {
  const rows = (
    await DB.prepare("SELECT case_id,state FROM case_erasure").all()
  ).results;
  const counts = { verified: 0, held: 0, cleared: 0 };
  for (const row of rows) {
    assert(Object.hasOwn(counts, row.state), "Unknown retention state");
    if (row.state === "verified")
      assert(
        await checkErasure(DB, R2, row.case_id),
        "Erasure evidence mismatch",
      );
    counts[row.state]++;
  }
  return counts;
}

async function inventory(bucket, prefix) {
  const list = await bucket.list({ prefix, limit: 1000 });
  assert(!list.truncated, "Expected a bounded synthetic inventory");
  return list.objects.map(({ key, etag }) => [key, etag]);
}

// Called only on an extra local copy of the stopped synthetic rehearsal.
// Each phase starts another platform proxy using the previous phase's files.
export async function exerciseErasure(open) {
  const prefix = "cases/mei/";
  const saved = await open(async ({ DB, R2 }) => {
    const first = (sql) => DB.prepare(sql).first();
    const session = crypto.randomUUID();
    await DB.prepare(
      "INSERT INTO session(id,userId,token,expiresAt,createdAt,updatedAt) VALUES(?,'mei',?,unixepoch()+3600,0,0)",
    )
      .bind(session, crypto.randomUUID())
      .run();
    const original = await first(
      "SELECT id,object_key FROM care_documents WHERE case_id='mei' LIMIT 1",
    );
    const guide = await first(
      "SELECT id FROM ai_runs WHERE case_id='mei' LIMIT 1",
    );
    assert(original && guide);
    const retained = await first(
      "SELECT (SELECT count(*) FROM care_events) events,(SELECT count(*) FROM credit_ledger) ledger",
    );
    const ari = await inventory(R2, "cases/ari/");
    const fonts = await inventory(R2, "system/fonts/");
    assert(ari.length && fonts.length);
    for (let i = 0; i < 21; i++)
      await putCaseObject(
        DB,
        R2,
        "mei",
        prefix + "cache/" + i,
        new Uint8Array([i]),
      );
    const keys = (await inventory(R2, prefix)).map(([key]) => key).sort();
    await requestErasure(DB, { id: "mei", session }, "mei");
    assert.equal(await reconcileErasure(DB, R2, "mei"), "held");
    assert((await inventory(R2, prefix)).length === keys.length);
    await assert.rejects(
      putCaseObject(DB, R2, "mei", prefix + "tmp/late", new Uint8Array([1])),
      { status: 404 },
    );
    // No deployed writer is allowed to release this hold.
    await DB.prepare(
      "UPDATE case_erasure SET state='cleared' WHERE case_id='mei' AND state='held'",
    ).run();
    let dropped = false;
    const fault = {
      list: (opts) => R2.list(opts),
      delete: async (key) => {
        await R2.delete(key);
        dropped = true;
        throw new Error("Lost removal reply");
      },
    };
    await assert.rejects(
      reconcileErasure(DB, fault, "mei"),
      /Lost removal reply/,
    );
    assert(dropped);
    assert.equal((await inventory(R2, prefix)).length, keys.length - 1);
    return { keys, ari, fonts, original, guide, retained };
  });
  await open(async ({ DB, R2 }) => {
    let state = "pending";
    for (let i = 0; i < saved.keys.length && state === "pending"; i++)
      state = await reconcileErasure(DB, R2, "mei");
    assert.equal(state, "verified");
    await completeIngestion(DB, R2, saved.original.id);
    await runGuide(DB, saved.guide.id, R2);
    assert.equal(await reconcileErasure(DB, R2, "mei"), "verified");
  });
  await open(async ({ DB, R2 }) => {
    const all = async (sql) => (await DB.prepare(sql).all()).results;
    assert.deepEqual(await all("PRAGMA foreign_key_check"), []);
    assert.deepEqual(await all("PRAGMA quick_check"), [{ quick_check: "ok" }]);
    assert.equal((await verifyErasureHistory({ DB, R2 })).verified, 1);
    assert.deepEqual(
      await all(`SELECT task FROM task_origins WHERE case_id='mei'
      UNION ALL SELECT task FROM task_releases WHERE case_id='mei'
      UNION ALL SELECT task FROM task_refreshes WHERE case_id='mei'
      UNION ALL SELECT task FROM task_audience WHERE case_id='mei'`),
      [],
    );
    assert.deepEqual(
      await all(`SELECT post FROM circle_stops WHERE case_id='mei'
      UNION ALL SELECT post FROM circle_refreshes WHERE case_id='mei'
      UNION ALL SELECT post FROM circle_audience WHERE case_id='mei'
      UNION ALL SELECT id FROM circle_updates WHERE case_id='mei'`),
      [],
    );
    await verifyTaskHistory(all);
    const [row] = await all("SELECT * FROM case_erasure WHERE case_id='mei'");
    const removed = await all(
      "SELECT object_key,removed FROM erasure_manifest WHERE case_id='mei' ORDER BY object_key",
    );
    assert(
      removed.length === saved.keys.length &&
        removed.every(
          (r, i) =>
            r.object_key === saved.keys[i] &&
            r.removed >= row.requested &&
            r.removed <= row.verified,
        ),
    );
    let digest = "polaris-erasure-v1";
    for (let i = 0; i <= removed.length; i += 100) {
      const entries = removed
        .slice(i, i + 100)
        .map((r) => [r.object_key, r.removed]);
      digest = createHash("sha256")
        .update(
          JSON.stringify([
            digest,
            "mei",
            "mei",
            row.requested,
            row.manifest_version,
            entries,
          ]),
        )
        .digest("hex");
    }
    assert.equal(row.manifest_digest, digest);
    assert.deepEqual(
      await all(
        "SELECT (SELECT count(*) FROM care_events) events,(SELECT count(*) FROM credit_ledger) ledger",
      ),
      [saved.retained],
    );
    await verifyGuideLedger(all);
    await verifyPaymentLedger(all);
    await verifyGuideShares(all);
    await verifyKeepsakes(all);
    assert.deepEqual(
      await all("SELECT id FROM guide_shares WHERE case_id='mei'"),
      [],
    );
    assert.deepEqual(await inventory(R2, "cases/ari/"), saved.ari);
    assert.deepEqual(await inventory(R2, "system/fonts/"), saved.fonts);
    // A mismatched restoration requires review. Never silently delete it.
    await R2.put(saved.original.object_key, new Uint8Array([1]));
    await assert.rejects(
      verifyErasureHistory({ DB, R2 }),
      /Erasure evidence mismatch/,
    );
    assert(await R2.head(saved.original.object_key));
    console.log(
      "Interrupted removal, cold verification, erased task receipts, retained ledger and restored object rejection passed",
      { removed: removed.length },
    );
  });
}
