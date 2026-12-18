import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import { planEntry } from "../../app/lib/v2/commands.ts";
import { currentEntries } from "../../app/lib/v2/visit.ts";
import { restoreActors } from "./restore-actors.mjs";

function check(condition) {
  if (!condition)
    throw new Error("Care preference history verification failed");
}

export async function verifyPreferences(db) {
  const { results } = await db
    .prepare(`SELECT e.case_id,e.id,e.kind,e.digest,e.actor=c.patient authorized,p.entry,p.replaces
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN plan_entries p ON p.id=e.id AND p.case_id=e.case_id
 WHERE (e.kind IN ('goal','directive','contact','comfort') OR p.entry->>'kind' IN ('goal','directive','contact','comfort'))
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')
 ORDER BY e.rowid`)
    .all();
  let changes = 0;
  let removals = 0;
  for (const group of Map.groupBy(results, (r) => r.case_id).values()) {
    const current = new Map();
    for (const row of group) {
      check(
        row.authorized &&
          typeof row.entry === "string" &&
          createHash("sha256").update(row.entry).digest("hex") === row.digest,
      );
      const input = planEntry.parse(JSON.parse(row.entry));
      check(
        input.kind === row.kind && row.replaces === (input.replaces ?? null),
      );
      if (input.replaces) {
        const parent = current.get(input.replaces);
        check(parent && parent.kind === input.kind);
        current.delete(input.replaces);
        if (input.retired) {
          check(parent.text === input.text && parent.phone === input.phone);
          removals++;
          continue;
        }
        changes++;
      }
      current.set(row.id, input);
    }
  }
  return { entries: results.length, changes, removals };
}

export async function runPreferenceDrill(db) {
  const before = await verifyPreferences(db);
  const [patient] = await restoreActors(db, ["preferences"]);
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(patient.id, patient.id)
    .run();
  const write = (key, input) => mutate(db, patient, patient.id, key, input);
  const list = async () =>
    currentEntries((await readCase(db, patient, patient.id)).plan);
  for (let i = 0; i < 6; i++) {
    const initial = {
      kind: "contact",
      text: "Contact " + i,
      phone: "+1 555 0100",
    };
    const { id: replaces } = await write("add" + i, initial);
    const options = ["+1 555 0101", "+1 555 0102"].map((phone) => ({
      ...initial,
      phone,
      replaces,
    }));
    const results = await Promise.allSettled(
      options.map((input, n) => write("edit" + i + n, input)),
    );
    const winner = results.findIndex((r) => r.status === "fulfilled");
    assert.notEqual(winner, -1);
    assert.equal(results[1 - winner].reason.status, 409);
    const saved = results[winner].value;
    assert.deepEqual(await write("edit" + i + winner, options[winner]), saved);
    const active = await list();
    assert.equal(active.length, 1);
    assert.equal(active[0].id, saved.id);
    await write("remove" + i, {
      ...options[winner],
      replaces: saved.id,
      retired: true,
    });
    assert.deepEqual(await list(), []);
  }
  assert.deepEqual(await verifyPreferences(db), {
    entries: before.entries + 18,
    changes: before.changes + 6,
    removals: before.removals + 6,
  });
  console.log(
    "Local D1 six competing contact corrections, retries and removals passed",
  );
}
