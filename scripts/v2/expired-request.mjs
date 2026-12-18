import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { localState } from "./local-state.mjs";

// Offline rehearsal databases only. Simulate a lost start without manually
// constructing a run or bypassing any part of its admission. Set the time
// of just the new event before the command trigger creates its work item.
// No clock on an existing job changes. No fixture hook ships in migrations.
export async function expiredRequest(db, admit) {
  assert(
    process.env.POLARIS_V2_REHEARSAL &&
      localState().startsWith(".wrangler/v2-rehearsal-"),
  );
  assert.equal(
    await db
      .prepare("SELECT version FROM care_space_identity")
      .first("version"),
    "polaris-v2",
  );
  // SQLite trigger definitions cannot bind parameters. Only generated hex
  // appears in the definition. A different request cannot use this clock.
  const key = randomBytes(16).toString("hex");
  const name = `fixture_clock_${key}`;
  try {
    await db
      .prepare(`CREATE TRIGGER ${name} AFTER INSERT ON care_events
 WHEN NEW.request_key='${key}' AND NEW.kind IN ('guide','upload','translateGuide')
 BEGIN
 UPDATE care_events SET recorded=NEW.recorded-901 WHERE id=NEW.id;
 END`)
      .run();
    const result = await admit(key);
    const expired = await db
      .prepare(
        "SELECT 1 FROM care_events WHERE id=? AND request_key=? AND recorded<=unixepoch()-900",
      )
      .bind(result.id, key)
      .first();
    assert(expired, "Missing historical admission");
    return { id: result.id, key };
  } finally {
    await db.prepare(`DROP TRIGGER IF EXISTS ${name}`).run();
  }
}
