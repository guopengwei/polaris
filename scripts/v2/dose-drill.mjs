import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import { planEntry } from "../../app/lib/v2/commands.ts";
import { similarDoses } from "../../app/lib/v2/doses.ts";
import { restoreActors } from "./restore-actors.mjs";

// Replay the review against what existed at the time, including doses that
// have since been corrected. Legacy reviews had no list of matching IDs.
export async function verifyDoseHistory(db) {
  const rows = await db
    .prepare(`SELECT e.id,e.case_id,e.kind,e.digest,e.actor=c.patient authorized,p.entry,p.replaces
    FROM care_events e JOIN care_cases c ON e.case_id=c.id
    LEFT JOIN plan_entries p ON p.id=e.id AND p.case_id=e.case_id
    WHERE (e.kind='dose' OR p.entry->>'kind'='dose') AND NOT EXISTS(
      SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')
    ORDER BY p.rowid`)
    .all();
  let corrections = 0;
  let reviews = 0;
  for (const group of Map.groupBy(rows.results, (r) => r.case_id).values()) {
    const current = new Map();
    for (const row of group) {
      const entry = planEntry.parse(JSON.parse(row.entry));
      assert(row.authorized && row.kind === "dose" && entry.kind === "dose");
      assert.equal(
        createHash("sha256").update(row.entry).digest("hex"),
        row.digest,
      );
      assert.equal(row.replaces, entry.replaces ?? null);
      if (row.replaces) {
        assert(current.delete(row.replaces));
        corrections++;
      }
      if (entry.reviewedAgainst) {
        const ids = similarDoses([...current.values()], entry)
          .map((r) => r.id)
          .sort();
        assert.equal(entry.reviewed === true, ids.length > 0);
        assert.deepEqual(ids, entry.reviewedAgainst);
        reviews++;
      }
      current.set(row.id, { id: row.id, entry });
    }
  }
  return { reports: rows.results.length, corrections, reviews };
}

export async function runDoseRaces(db) {
  const [patient] = await restoreActors(db, ["dose"]);
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(patient.id, patient.id)
    .run();
  const log = (key, input) => mutate(db, patient, patient.id, key, input);
  for (let i = 0; i < 6; i++) {
    const dose = {
      kind: "dose",
      text: "Fixture " + i,
      quantity: "1.50",
      unit: "mL",
      at: "2026-11-01T01:15:00-08:00",
      zone: "America/Los_Angeles",
      asNeeded: false,
    };
    const first = await log("first" + i, dose);
    const candidate = { ...dose, reviewed: true, reviewedAgainst: [first.id] };
    const keys = ["left" + i, "right" + i];
    const outcomes = await Promise.allSettled(
      keys.map((key) => log(key, candidate)),
    );
    assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 1);
    const winner = outcomes.findIndex((r) => r.status === "fulfilled");
    assert.equal(outcomes[1 - winner].reason.status, 409);
    const saved = outcomes[winner].value;
    await log("fix" + i, {
      ...candidate,
      replaces: saved.id,
      quantity: "1.25",
    });
    assert.deepEqual(await log(keys[winner], candidate), saved);
    await assert.rejects(log(keys[1 - winner], candidate), { status: 409 });
  }
  assert.equal((await readCase(db, patient, patient.id)).plan.length, 18);
  await verifyDoseHistory(db);
  console.log(
    "Six concurrent dose reviews, corrections and exact retries passed",
  );
}
