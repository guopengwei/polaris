import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { verifyCaseView } from "../../app/lib/v2/attestation.server.ts";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import { restoreActors } from "./restore-actors.mjs";

// Reconstruct the opt-in in force when each request was sent, even when
// all of the grants have since been closed. Never print text or identities.
export async function verifyHelperHistory(db) {
  const history = (
    await db
      .prepare(`SELECT e.kind,e.id,e.actor,e.digest,e.case_id,g.id AS sender,g.member,i.scope,
  c.enabled, r.body,
  (SELECT json_group_array(a.choice) FROM helper_audience a WHERE a.request=e.id AND a.case_id=e.case_id) targets
  FROM care_events e
  LEFT JOIN support_choices c ON c.id=e.id AND c.case_id=e.case_id AND e.kind='supportAvailability'
  LEFT JOIN helper_requests r ON r.id=e.id AND r.case_id=e.case_id AND e.kind='helperSupport'
  LEFT JOIN care_grants g ON g.id=coalesce(c.grant_id,r.grant_id) AND g.case_id=e.case_id
  LEFT JOIN care_invitations i ON i.id=g.invitation
  WHERE e.kind IN ('supportAvailability','helperSupport') AND NOT EXISTS
   (SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')
  ORDER BY e.rowid`)
      .all()
  ).results;
  const latest = new Map();
  const open = new Map();
  const counts = { choices: 0, requests: 0, recipients: 0 };
  function check(ok) {
    if (!ok) throw new Error("Invalid helper support history");
  }
  for (const row of history) {
    const { kind, sender: grant, case_id: caseId } = row;
    check(row.actor === row.member && row.scope === "coordinate");
    let command;
    if (kind === "supportAvailability") {
      const prior = latest.get(grant) ?? null;
      check(row.enabled === (open.has(prior) ? 0 : 1));
      open.delete(prior);
      if (row.enabled) open.set(row.id, { grant, caseId });
      latest.set(grant, row.id);
      command = { kind, grant, enabled: !!row.enabled, prior };
      counts.choices++;
    } else {
      const offers = JSON.parse(row.targets).sort();
      check(
        offers.length > 0 &&
          offers.length <= 12 &&
          offers.every(
            (id) =>
              open.get(id)?.caseId === caseId && open.get(id)?.grant !== grant,
          ),
      );
      command = { kind, grant, offers, text: row.body, reviewed: true };
      counts.requests++;
      counts.recipients += offers.length;
    }
    check(
      createHash("sha256").update(JSON.stringify(command)).digest("hex") ===
        row.digest,
    );
  }
  const totals = await db
    .prepare(`SELECT (SELECT count(*) FROM support_choices) choices,
 (SELECT count(*) FROM helper_requests) requests,(SELECT count(*) FROM helper_audience) recipients`)
    .first();
  check(Object.keys(counts).every((key) => counts[key] === totals[key]));
  return counts;
}

export async function runHelperRaces(db) {
  const before = await verifyHelperHistory(db);
  const [patient, author, first, second] = await restoreActors(db, [
    "patient",
    "author",
    "first",
    "second",
  ]);
  const id = patient.id;
  await db.prepare("INSERT INTO care_cases VALUES(?,?)").bind(id, id).run();
  const write = (person, command, key = crypto.randomUUID()) =>
    mutate(db, person, id, key, command);
  const join = async (person) => {
    const invite = await write(patient, {
      kind: "invite",
      scope: "coordinate",
      recipient: person.id + "@example.test",
    });
    return (await write(person, { kind: "accept", invitation: invite.id })).id;
  };
  const sender = await join(author);
  const pinned = await join(first);
  const changing = await join(second);
  const offer = (person, grant, prior = null, enabled = true) =>
    write(person, { kind: "supportAvailability", grant, enabled, prior });
  const fixed = await offer(first, pinned);
  let prior = null;
  let delivered = 0;
  for (let i = 0; i < 10; i++) {
    const active = await offer(second, changing, prior);
    const key = crypto.randomUUID();
    const send = () =>
      write(
        author,
        {
          kind: "helperSupport",
          grant: sender,
          offers: [fixed.id, active.id],
          text: "Synthetic shift " + i,
          reviewed: true,
        },
        key,
      );
    const stop = async () => {
      // The first ordered send reached both recipients before opt-out.
      const loaded =
        i === 0
          ? { ...(await readCase(db, second, id)), assigned: null }
          : null;
      if (loaded) {
        assert.equal(loaded.helperSupport.requests.length, 1);
        await verifyCaseView(db, second, id, loaded);
      }
      const result = await offer(second, changing, active.id, false);
      if (loaded)
        await assert.rejects(verifyCaseView(db, second, id, loaded), {
          status: 404,
        });
      return result;
    };
    const [a, b] = i % 2 ? [stop, send] : [send, stop];
    const results =
      i < 2
        ? [
            ...(await Promise.allSettled([a()])),
            ...(await Promise.allSettled([b()])),
          ]
        : await Promise.allSettled([a(), b()]);
    const sent = results[i % 2];
    const stopped = results[1 - (i % 2)];
    assert.equal(stopped.status, "fulfilled");
    prior = stopped.value.id;
    if (i < 2) assert.equal(sent.status, i ? "rejected" : "fulfilled");
    if (sent.status === "fulfilled") {
      delivered++;
      assert.equal((await send()).id, sent.value.id);
    } else {
      assert.equal(sent.reason.status, 409);
      await assert.rejects(send(), { status: 409 });
    }
    assert.equal(
      (await readCase(db, first, id)).helperSupport.requests.length,
      delivered,
    );
    assert.equal(
      (await readCase(db, second, id)).helperSupport.requests.length,
      0,
    );
    assert.equal((await readCase(db, patient, id)).helperSupport, null);
  }
  const after = await verifyHelperHistory(db);
  assert.equal(after.choices - before.choices, 21);
  assert.equal(after.requests - before.requests, delivered);
  assert.equal(after.recipients - before.recipients, 2 * delivered);
  console.log("Local D1 2 ordered and 8 concurrent helper withdrawals passed", {
    delivered,
    rejected: 10 - delivered,
  });
}
