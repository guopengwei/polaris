import assert from "node:assert/strict";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import { checkInReceipt } from "../../app/lib/v2/checkin.server.ts";
import { checkInConsent } from "../../app/lib/v2/drafts.ts";
import { hintFor } from "../../app/lib/v2/live.server.ts";
import {
  applyCredential,
  repairCoverage,
  reviewCredential,
  teamInbox,
} from "../../app/lib/v2/team.server.ts";
import { restoreActors } from "./restore-actors.mjs";
import { verifyCompanion } from "./verify-companion.mjs";
import { verifyEscalations } from "./verify-escalations.mjs";
import { verifyBackupHistory, verifyCheckIns } from "./verify-evidence.mjs";

// Only invoked on the disposable local restore copy, after recovery checks.
// The synthetic users are separate from the case whose history we verified.
export async function runBackupRaces(db) {
  const all = async (sql) => (await db.prepare(sql).all()).results;
  const run = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .run();
  const original = await verifyBackupHistory(all);
  const before = await verifyEscalations(all);
  const actors = await restoreActors(db, [
    "patient",
    "reviewer",
    "primary",
    "backup",
  ]);
  const [patient, reviewer, primary, backup] = actors;
  const caseId = patient.id;
  await run("insert into care_cases(id,patient) values(?,?)", caseId, caseId);
  await run("insert into credential_reviewers values(?)", reviewer.id);
  const write = (who, key, body) => mutate(db, who, caseId, key, body);
  async function grant(person) {
    await applyCredential(db, person, "nurse");
    await reviewCredential(db, reviewer, person.id, true);
    const { id: invitation } = await write(patient, person.id, {
      kind: "invite",
      scope: "nurse",
      recipient: person.id + "@example.test",
    });
    return (await write(person, "join", { kind: "accept", invitation })).id;
  }
  const team = await grant(primary);
  const target = await grant(backup);
  const roster = (await readCase(db, patient, caseId)).members;
  const teamCredential = roster.find((m) => m.id === team).credential;
  const credential = roster.find((m) => m.id === target).credential;
  const sender = {
    actor: primary,
    caseId,
    scope: "nurse",
    grant: team,
    credential: teamCredential,
  };
  const receiver = { ...sender, actor: backup, grant: target, credential };
  async function checkRefresh(item, revision, primaryResult, backupResult) {
    const change = { kind: "followUp", item, revision };
    assert.equal(await hintFor(db, sender, change), primaryResult);
    assert.equal(await hintFor(db, receiver, change), backupResult);
  }
  let primaryWon = 0;
  let backupWon = 0;
  let cancelWon = 0;
  for (let i = 0; i < 20; i++) {
    const { id: item } = await write(patient, "entry" + i, {
      kind: "checkin",
      team,
      teamCredential,
      text: "Synthetic concurrent drill " + i,
      critical: true,
    });
    // Simulate the scheduler transition without rewriting the original deadline.
    await run(
      "update care_escalations set state='overdue',changed_by=NULL,revision=revision+1 where id=? and case_id=? and state='open'",
      item,
      caseId,
    );
    const { id: request } = await write(patient, "offer" + i, {
      kind: "requestBackup",
      grant: target,
      credential,
      item,
      revision: 2,
      reviewed: true,
    });
    await repairCoverage(db);
    const take = () =>
      write(backup, "accept" + i, {
        kind: "acceptBackup",
        request,
        item,
        revision: 3,
        reviewed: true,
      });
    // Alternate the competing action and invocation order. Either
    // command may arrive first. Never require a particular distribution.
    const claim =
      i % 2 === 0
        ? () =>
            write(primary, "primary" + i, {
              kind: "acknowledge",
              item,
              revision: 3,
            })
        : () =>
            write(patient, "cancel" + i, {
              kind: "cancelBackup",
              item,
              revision: 3,
              request,
            });
    const responses = await Promise.allSettled(
      (i % 4 < 2 ? [take, claim] : [claim, take]).map((f) => f()),
    );
    assert.equal(responses.filter((r) => r.status === "fulfilled").length, 1);
    const reject = responses.find((r) => r.status === "rejected");
    assert([404, 409].includes(reject.reason.status));
    const row = await db
      .prepare("select state,owner,revision from care_escalations where id=?")
      .bind(item)
      .first();
    assert.equal(row.revision, 4);
    if (row.owner === target) {
      assert.equal(row.state, "acknowledged");
      backupWon++;
      await take();
    } else if (row.state === "overdue") {
      cancelWon++;
      assert.equal(i % 2, 1);
      await write(primary, "after" + i, {
        kind: "acknowledge",
        item,
        revision: 4,
      });
    } else {
      assert.equal(row.state, "acknowledged");
      assert.equal(i % 2, 0);
      primaryWon++;
      await checkRefresh(item, 4, "refresh", "refresh");
    }
    const [primaryInbox, backupInbox] = await Promise.all([
      teamInbox(db, primary, caseId),
      teamInbox(db, backup, caseId),
    ]);
    assert.equal(primaryInbox.length + backupInbox.length, 1);
    const winner = primaryInbox.length ? primary : backup;
    const pending = primaryInbox[0] ?? backupInbox[0];
    assert.equal(pending.state, "acknowledged");
    await write(winner, "answer" + i, {
      kind: "respond",
      item,
      revision: pending.revision,
      text: "Reviewed fixture",
    });
  }
  const resolved = await db
    .prepare(
      "SELECT count(*) resolved FROM care_escalations WHERE case_id=? AND state='resolved' AND reply='Reviewed fixture'",
    )
    .bind(caseId)
    .first("resolved");
  assert.equal(resolved, 20);
  assert.equal(
    (await verifyEscalations(all)).captured - before.captured,
    100 + cancelWon,
  );
  const total = await verifyBackupHistory(all);
  assert.equal(total.requested, original.requested + 20);
  assert.equal(total.accepted, original.accepted + backupWon);
  assert.equal(total.cancelled, original.cancelled + cancelWon);
  assert.equal((await all("pragma foreign_key_check")).length, 0);
  console.log("Local D1 20 concurrent decision races passed", {
    primaryWon,
    backupWon,
    cancelWon,
  });

  // Exercise both legal orders, then race the last reply from the sender
  // against acceptance by the receiving nurse at the same revision.
  const prior = await verifyEscalations(all);
  let accepted = 0;
  for (let i = 0; i < 10; i++) {
    const { id: item } = await write(patient, "pair" + i, {
      kind: "checkin",
      team,
      teamCredential,
      backup: target,
      backupCredential: credential,
      text: "Handoff drill",
      critical: true,
    });
    await write(primary, "ack" + i, { kind: "acknowledge", item, revision: 1 });
    const { id: offer } = await write(primary, "send" + i, {
      kind: "handoff",
      item,
      revision: 2,
      backup: target,
      situation: "Synthetic observation",
      background: "Fixture",
      assessment: "Reviewed",
      recommendation: "Follow up",
      reviewed: true,
    });
    const receive = () =>
      write(backup, "take" + i, { kind: "takeover", item, revision: 3 });
    const reply = () =>
      write(primary, "close" + i, {
        kind: "respond",
        item,
        revision: 3,
        text: "Primary reply",
      });
    const [a, b] = i % 2 ? [reply, receive] : [receive, reply];
    const results =
      i < 2
        ? [
            ...(await Promise.allSettled([a()])),
            ...(await Promise.allSettled([b()])),
          ]
        : await Promise.allSettled([a(), b()]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    if (i < 2) assert.equal(results[0].status, "fulfilled");
    assert(
      [404, 409].includes(
        results.find((r) => r.status === "rejected").reason.status,
      ),
    );
    const took = results[i % 2];
    const moved = took.status === "fulfilled";
    const rows = (
      await db
        .prepare(
          "SELECT owner,credential,state,transfer_event FROM escalation_history WHERE item=? ORDER BY revision",
        )
        .bind(item)
        .all()
    ).results;
    const originalOwner = {
      owner: team,
      credential: teamCredential,
      transfer_event: null,
    };
    assert.deepEqual(rows, [
      { ...originalOwner, state: "open" },
      { ...originalOwner, state: "acknowledged" },
      { ...originalOwner, state: "acknowledged", transfer_event: offer },
      moved
        ? {
            owner: target,
            credential,
            state: "acknowledged",
            transfer_event: took.value.id,
          }
        : { ...originalOwner, state: "resolved" },
    ]);
    await checkRefresh(item, 4, "refresh", "refresh");
    if (moved) {
      accepted++;
      assert.equal((await receive()).id, took.value.id);
      await write(backup, "finish" + i, {
        kind: "respond",
        item,
        revision: 4,
        text: "Receiving nurse reply",
      });
      await checkRefresh(item, 5, "skip", "refresh");
    } else await reply();
  }
  assert.equal(
    (await verifyEscalations(all)).captured - prior.captured,
    40 + accepted,
  );
  console.log(
    "Local D1 2 ordered handoffs and 8 concurrent transfer races passed",
    { accepted, resolvedBySender: 10 - accepted },
  );

  // Two tabs can disagree about both wording and recipients. The first
  // reviewed command consumes the permission even if its response is lost.
  const originalCheckIns = await verifyCheckIns(all);
  const originalPermissions = await verifyCompanion(all);
  let shared = 0;
  for (let index = 0; index < 10; index++) {
    const { id: consent } = await write(
      patient,
      "voice-consent-" + index,
      checkInConsent,
    );
    const entry = {
      kind: "checkin",
      critical: false,
      text: "Private correction",
      voice: { consent, reviewed: true },
    };
    const teamEntry = {
      ...entry,
      text: "Reviewed shared correction",
      team,
      teamCredential,
      backup: target,
      backupCredential: credential,
    };
    const commands = index % 2 ? [teamEntry, entry] : [entry, teamEntry];
    const send = (command) => write(patient, consent, command);
    const outcomes =
      index < 2
        ? [
            ...(await Promise.allSettled([send(commands[0])])),
            ...(await Promise.allSettled([send(commands[1])])),
          ]
        : await Promise.allSettled(commands.map(send));
    const winningIndex = outcomes.findIndex((r) => r.status === "fulfilled");
    assert(winningIndex >= 0);
    if (index < 2) assert.equal(winningIndex, 0);
    const loser = outcomes[1 - winningIndex];
    assert.equal(loser.status, "rejected");
    assert.equal(loser.reason.status, 409);
    const winner = commands[winningIndex];
    const { id: item } = outcomes[winningIndex].value;
    assert.deepEqual(await send(winner), { id: item });
    assert.deepEqual(await checkInReceipt(db, patient, caseId, consent), {
      id: item,
      shared: !!winner.team,
    });
    const cards = await teamInbox(db, primary, caseId);
    assert.equal(cards.length, winner.team ? 1 : 0);
    assert.deepEqual(await teamInbox(db, backup, caseId), []);
    if (winner.team) {
      shared++;
      assert.equal(cards[0].text, teamEntry.text);
      await write(primary, "voice-ack-" + index, {
        kind: "acknowledge",
        item,
        revision: 1,
      });
      await write(primary, "voice-reply-" + index, {
        kind: "respond",
        item,
        revision: 2,
        text: "Sample reply",
      });
    }
  }
  const finalCheckIns = await verifyCheckIns(all);
  assert.equal(finalCheckIns.shared - originalCheckIns.shared, shared);
  assert.equal(finalCheckIns.personal - originalCheckIns.personal, 10 - shared);
  assert.equal(
    (await verifyCompanion(all)).consents - originalPermissions.consents,
    10,
  );
  console.log(
    "Local D1 2 ordered and 8 concurrent dictated check-in decisions passed",
    { shared, personal: 10 - shared },
  );

  // The same grant may acquire a new credential between a patient's
  // recipient review and submission. Race both positions and both orders.
  const start = await verifyCheckIns(all);
  let committed = 0;
  for (let i = 0; i < 16; i++) {
    const changing = i % 2 === 0 ? primary : backup;
    const roster = (await readCase(db, patient, caseId)).members;
    const key = crypto.randomUUID();
    const input = {
      kind: "checkin",
      critical: true,
      text: "Staff renewal sample",
      team,
      teamCredential: roster.find((m) => m.id === team).credential,
      backup: target,
      backupCredential: roster.find((m) => m.id === target).credential,
    };
    const { id: application } = await applyCredential(db, changing, "nurse");
    const current =
      changing === primary ? input.teamCredential : input.backupCredential;
    const renew = () =>
      reviewCredential(db, reviewer, changing.id, true, "nurse", {
        application,
        previous: current,
        key: crypto.randomUUID(),
      });
    const submit = () => write(patient, key, input);
    const first = i % 4 < 2;
    // First cover each ordered outcome, then race the same operations.
    const [a, b] = first ? [submit, renew] : [renew, submit];
    const result =
      i < 4
        ? [
            ...(await Promise.allSettled([a()])),
            ...(await Promise.allSettled([b()])),
          ]
        : await Promise.allSettled([a(), b()]);
    const admission = result[first ? 0 : 1];
    assert.equal(result[first ? 1 : 0].status, "fulfilled");
    if (i < 4) assert.equal(admission.status, first ? "fulfilled" : "rejected");
    const receipt = await checkInReceipt(db, patient, caseId, key);
    if (admission.status === "fulfilled") {
      committed++;
      assert.deepEqual(receipt, { id: admission.value.id, shared: true });
      assert.deepEqual(await submit(), admission.value);
      const pinned = await db
        .prepare(`SELECT e.credential original,t.credential secondary
       FROM care_escalations e JOIN care_transfers t ON t.item=e.id WHERE e.id=?`)
        .bind(receipt.id)
        .first();
      assert.deepEqual(pinned, {
        original: input.teamCredential,
        secondary: input.backupCredential,
      });
    } else {
      assert.equal(admission.reason.status, 409);
      assert.equal(receipt, null);
      await assert.rejects(submit(), { status: 409 });
    }
  }
  const end = await verifyCheckIns(all);
  await verifyEscalations(all);
  assert.equal(end.shared - start.shared, committed);
  assert.equal(end.personal, start.personal);
  console.log(
    "Local D1 4 ordered check-in renewals and 12 concurrent races passed",
    {
      committed,
      rejected: 16 - committed,
    },
  );
}
