import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  answerInvitation,
  inbox,
  mutate,
  resolveCaseAccess,
} from "../../app/lib/v2/care.server.ts";
import { restoreActors } from "./restore-actors.mjs";

const fingerprint = (input) =>
  createHash("sha256").update(JSON.stringify(input)).digest("hex");

// Reconstruct consent from the issue and acceptance receipts. Current
// addresses and professional standing cannot establish past authority.
export async function verifyMembershipHistory(db) {
  const query = async (sql) => (await db.prepare(sql).all()).results;
  const rows =
    await query(`SELECT i.id,i.case_id,i.recipient,i.scope,i.expires,i.accepted,
    c.patient,e.actor,e.kind,e.digest,e.recorded,e.rowid AS issued,
    g.id AS grantId,g.member,g.scope AS currentScope,g.confirmed,g.revoked,
    a.actor AS respondent,a.kind AS response,a.digest AS receipt,
    a.recorded AS replied,a.rowid AS sequence,
    EXISTS(SELECT 1 FROM care_events x WHERE x.case_id=i.case_id
      AND x.kind='archive' AND x.rowid>e.rowid) OR
      EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=i.case_id) AS closedCase,
    i.expires>unixepoch() AS unexpired,
    EXISTS(SELECT 1 FROM care_grants m JOIN user u ON u.id=m.member
      WHERE m.case_id=i.case_id AND m.revoked IS NULL AND u.email=i.recipient
      AND i.accepted IS NULL AND i.expires>unixepoch()) AS overlap
    FROM care_invitations i JOIN care_cases c ON c.id=i.case_id
    JOIN care_events e ON e.id=i.id AND e.case_id=i.case_id
    LEFT JOIN care_grants g ON g.invitation=i.id AND g.case_id=i.case_id
    LEFT JOIN care_events a ON a.id=g.id AND a.case_id=g.case_id`);
  const decisions =
    await query(`SELECT case_id,actor,kind,digest,recorded,rowid AS sequence
    FROM care_events WHERE kind IN ('confirm','downgrade','revoke')`);
  const pending = new Map(decisions.map((d) => [d.digest, d]));
  assert.equal(pending.size, decisions.length);
  let accepted = 0;
  for (const row of rows) {
    const { recipient, scope, grantId: grant } = row;
    assert(row.actor === row.patient && row.kind === "invite");
    assert(row.digest === fingerprint({ kind: "invite", recipient, scope }));
    assert(!row.overlap);
    // Archive and erasure overwrite even an already expired offer's
    // deadline. Neither can reactivate an offer or grant on restoration.
    if (row.closedCase && !grant) assert(!row.unexpired);
    else assert(row.expires <= row.recorded + 86400);
    if (!grant) {
      assert.equal(row.accepted, null);
      continue;
    }
    accepted++;
    assert(row.response === "accept" && row.respondent === row.member);
    assert(row.receipt === fingerprint({ kind: "accept", invitation: row.id }));
    assert(
      row.issued < row.sequence &&
        row.accepted === row.replied &&
        row.recorded <= row.accepted &&
        row.accepted < row.expires,
    );
    let sequence = row.sequence;
    function take(kind) {
      const digest = fingerprint({ kind, grant });
      const event = pending.get(digest);
      if (!event) return null;
      assert(
        event.case_id === row.case_id &&
          event.actor === row.patient &&
          event.kind === kind &&
          event.sequence > sequence,
      );
      sequence = event.sequence;
      pending.delete(digest);
      return event;
    }
    const confirmed = take("confirm");
    const lowered = take("downgrade");
    const removed = take("revoke");
    assert(!confirmed || scope === "manage");
    assert(!lowered || scope !== "view");
    assert(row.currentScope === (lowered ? "view" : scope));
    assert(
      row.confirmed ===
        (lowered || row.revoked !== null
          ? null
          : (confirmed?.recorded ?? null)),
    );
    if (row.closedCase) assert(row.revoked !== null);
    if (removed) assert(row.revoked === removed.recorded);
    if (row.revoked !== null) assert(row.revoked >= row.accepted);
  }
  assert.equal(pending.size, 0);
  const [counts] = await query(`SELECT
    (SELECT count(*) FROM care_events WHERE kind='invite') AS issued,
    (SELECT count(*) FROM care_events WHERE kind='accept') AS accepted,
    (SELECT count(*) FROM care_grants) AS grants`);
  assert.deepEqual(counts, { issued: rows.length, accepted, grants: accepted });
  return { issued: rows.length, accepted };
}

export async function verifyInvitationHistory(db) {
  const rows = (
    await db
      .prepare(`SELECT e.kind,e.actor,e.digest,e.recorded,x.invitation,x.original_expiry,
    i.accepted,i.expires,i.recipient,c.patient,u.email,g.id AS grantId
    FROM care_events e
    LEFT JOIN invitation_closures x ON x.id=e.id AND x.case_id=e.case_id
    LEFT JOIN care_invitations i ON i.id=x.invitation AND i.case_id=e.case_id
    LEFT JOIN care_grants g ON g.invitation=i.id
    JOIN care_cases c ON c.id=e.case_id JOIN user u ON u.id=e.actor
    WHERE e.kind IN ('withdrawInvite','declineInvite')`)
      .all()
  ).results;
  assert.equal(
    rows.length,
    await db.prepare("SELECT count(*) n FROM invitation_closures").first("n"),
  );
  let declined = 0;
  for (const row of rows) {
    const { kind, invitation } = row;
    assert(invitation && row.original_expiry > row.recorded);
    assert.equal(row.grantId, null);
    assert.equal(row.accepted, null);
    assert(row.expires <= Math.floor(Date.now() / 1000));
    if (kind === "withdrawInvite") assert(row.actor === row.patient);
    else {
      assert(row.recipient === row.email);
      declined++;
    }
    assert.equal(row.digest, fingerprint({ kind, invitation }));
  }
  return { declined, withdrawn: rows.length - declined };
}

// Run only against a disposable copy. Model two people answering the same
// invitation from loaded pages. The losing action must leave no event or grant.
export async function runInvitationRaces(db) {
  const [owner, helper] = await restoreActors(db, ["owner", "helper"]);
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(owner.id, owner.id)
    .run();
  const write = (actor, key, input) => mutate(db, actor, owner.id, key, input);
  const wins = { accept: 0, declineInvite: 0, withdrawInvite: 0 };
  for (let i = 0; i < 12; i++) {
    const { id: invitation } = await write(owner, "invite" + i, {
      kind: "invite",
      scope: "coordinate",
      recipient: helper.id + "@example.test",
    });
    const reply = (kind) => () =>
      write(helper, invitation, { kind, invitation });
    const close = () =>
      write(owner, "stop" + i, { kind: "withdrawInvite", invitation });
    const compete = [reply("accept"), i % 2 ? close : reply("declineInvite")];
    if (i % 4 < 2) compete.reverse();
    const outcomes = await Promise.allSettled(compete.map((run) => run()));
    assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 1);
    assert(
      [404, 409].includes(
        outcomes.find((r) => r.status === "rejected").reason.status,
      ),
    );
    const decisions = (
      await db
        .prepare(`SELECT id,kind FROM care_events WHERE case_id=?
      AND ((actor=? AND request_key=?) OR (actor=? AND request_key=?))`)
        .bind(owner.id, helper.id, invitation, owner.id, "stop" + i)
        .all()
    ).results;
    assert.equal(decisions.length, 1);
    const [{ kind, id }] = decisions;
    wins[kind]++;
    const retry =
      kind === "withdrawInvite"
        ? await close()
        : await answerInvitation(db, helper, invitation, kind);
    assert.equal(retry.id, id);
    assert.deepEqual((await inbox(db, helper)).invitations, []);
    const access = await resolveCaseAccess(db, helper, owner.id);
    if (kind === "accept") {
      assert.equal(access.grant, id);
      await write(owner, "remove" + i, { kind: "revoke", grant: id });
    } else assert.equal(access, null);
    await assert.rejects(answerInvitation(db, helper, invitation, "accept"), {
      status: 404,
    });
  }
  const offer = {
    kind: "invite",
    recipient: helper.id + "@example.test",
    scope: "view",
  };
  const staff = await write(owner, "staff", { ...offer, scope: "nurse" });
  const { id: grant } = await answerInvitation(db, helper, staff.id, "accept");
  assert.equal(await resolveCaseAccess(db, helper, owner.id), null);
  await assert.rejects(write(owner, "view", { kind: "downgrade", grant }), {
    status: 409,
  });
  await assert.rejects(write(owner, "helper", offer), { status: 409 });
  await write(owner, "remove", { kind: "revoke", grant });
  assert.deepEqual((await inbox(db, helper)).invitations, []);
  const fresh = await write(owner, "helper", offer);
  const next = await answerInvitation(db, helper, fresh.id, "accept");
  assert.notEqual(next.id, grant);
  await assert.rejects(answerInvitation(db, helper, staff.id, "accept"), {
    status: 404,
  });
  await verifyMembershipHistory(db);
  await verifyInvitationHistory(db);
  console.log("Local D1 12 competing invitation decisions passed", wins);
}
