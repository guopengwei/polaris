import assert from "node:assert/strict";
import { mutate } from "../../app/lib/v2/care.server.ts";
import {
  applyCredential,
  credentialQueue,
  reviewCredential,
} from "../../app/lib/v2/credentials.server.ts";
import { repairCoverage } from "../../app/lib/v2/team.server.ts";
import { restoreActors } from "./restore-actors.mjs";
import { verifyStaffClosures } from "./verify-evidence.mjs";

export async function runCredentialRaces(db) {
  const [applicant, first, second] = await restoreActors(db, [
    "applicant",
    "reviewer",
    "reviewer",
  ]);
  await db
    .prepare("INSERT INTO credential_reviewers(actor) VALUES (?),(?)")
    .bind(first.id, second.id)
    .run();
  const reviewers = [first, second];
  let previous = null;
  let replay;
  for (let i = 0; i < 8; i++) {
    const submitted = { key: crypto.randomUUID(), previous };
    const { id: application } = await applyCredential(
      db,
      applicant,
      "nurse",
      submitted,
    );
    const decisions = await Promise.all(
      reviewers.map(async (actor, index) => {
        const item = (await credentialQueue(db, actor)).find(
          (r) => r.subject === applicant.id,
        );
        assert.equal(item.previous, previous);
        assert.equal(item.application, application);
        const expected = { key: crypto.randomUUID(), previous, application };
        const approve = index === i % 2;
        return () =>
          reviewCredential(db, actor, applicant.id, approve, "nurse", expected);
      }),
    );
    if (replay) assert.equal((await replay()).id, previous);
    const outcomes = await Promise.allSettled(
      decisions.map((decide) => decide()),
    );
    assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
    const won = outcomes.findIndex((o) => o.status === "fulfilled");
    assert.equal(outcomes[1 - won].reason.status, 409);
    previous = outcomes[won].value.id;
    replay = decisions[won];
    const receipt = await db
      .prepare(`SELECT r.id,r.reviewer,r.approved FROM credential_applications a
      JOIN credential_reviews r ON r.id=a.review AND r.subject=a.subject AND r.scope=a.scope
      WHERE a.id=?`)
      .bind(application)
      .first();
    assert.deepEqual(receipt, {
      id: previous,
      reviewer: reviewers[won].id,
      approved: Number(won === i % 2),
    });
    assert.equal(
      (await applyCredential(db, applicant, "nurse", submitted)).id,
      application,
    );
  }
  assert.equal(
    await db
      .prepare("SELECT count(*) n FROM credential_reviews WHERE subject=?")
      .bind(applicant.id)
      .first("n"),
    8,
  );
  await db
    .prepare("DELETE FROM credential_reviewers WHERE actor IN (?,?)")
    .bind(first.id, second.id)
    .run();
  await assert.rejects(replay(), { status: 403 });
  console.log(
    "Eight competing credential decisions, late replies and reviewer removal passed",
  );
}

// Exceed the scheduled repair limit on the isolated copy. Approval can
// arrive while the next batch is pending. All cases lose access on time.
export async function runStaffExpiry(db) {
  const all = async (sql) => (await db.prepare(sql).all()).results;
  const run = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .run();
  const [reviewer, applicant, ...patients] = await restoreActors(db, [
    "reviewer",
    "navigator",
    ...Array(27).fill("patient"),
  ]);
  await run("INSERT INTO credential_reviewers(actor) VALUES(?)", reviewer.id);
  const approve = () =>
    reviewCredential(db, reviewer, applicant.id, true, "navigator");
  await applyCredential(db, applicant, "navigator");
  const { id: approval } = await approve();
  for (const person of patients) {
    await run(
      "INSERT INTO care_cases(id,patient) VALUES(?,?)",
      person.id,
      person.id,
    );
    const { id: invitation } = await mutate(db, person, person.id, "invite", {
      kind: "invite",
      scope: "navigator",
      recipient: applicant.id + "@example.test",
    });
    const { id: grant } = await mutate(
      db,
      applicant,
      person.id,
      crypto.randomUUID(),
      {
        kind: "accept",
        invitation,
      },
    );
    const { id: task } = await mutate(db, person, person.id, "ride", {
      kind: "task",
      text: "Sample ride",
      recipients: [grant],
    });
    await mutate(db, applicant, person.id, crypto.randomUUID(), {
      kind: "claim",
      task,
      revision: 1,
    });
  }
  const count = (sql) => db.prepare(sql).bind(applicant.id).first("n");
  const access = () =>
    count("SELECT count(*) n FROM care_access WHERE actor=?");
  const closed = () =>
    count(
      "SELECT count(*) n FROM staff_grant_closures x JOIN care_grants g ON g.id=x.grant_id WHERE g.member=? AND x.reason='expired'",
    );
  assert.equal(await access(), 27);
  // Move only the drill's membership timeline, including its issue and
  // acceptance receipts, ten minutes back on this disposable copy.
  await run(
    `UPDATE care_events SET recorded=recorded-600 WHERE id IN (
       SELECT invitation FROM care_grants WHERE member=?
       UNION ALL SELECT id FROM care_grants WHERE member=?)`,
    applicant.id,
    applicant.id,
  );
  await run(
    "UPDATE care_invitations SET accepted=accepted-600,expires=expires-600 WHERE id IN(SELECT invitation FROM care_grants WHERE member=?)",
    applicant.id,
  );
  await run(
    "UPDATE credential_reviews SET recorded=unixepoch()-3900,expires=unixepoch()-300 WHERE id=?",
    approval,
  );
  assert.equal(await access(), 0);
  await repairCoverage(db);
  assert.equal(await closed(), 25);
  assert.equal(await access(), 0);
  await applyCredential(db, applicant, "navigator");
  await Promise.all([approve(), repairCoverage(db)]);
  assert.equal(await closed(), 27);
  assert.equal(await access(), 0);
  assert.equal(
    await count(
      "SELECT count(*) n FROM room_intents i JOIN care_grants g ON g.case_id=i.case_id WHERE g.member=?",
    ),
    27,
  );
  await verifyStaffClosures(all);
  assert.equal(
    await db
      .prepare(`SELECT count(*) n FROM task_releases a JOIN care_tasks t ON t.id=a.task
   JOIN staff_grant_closures x ON x.grant_id=a.grant_id AND x.review=a.review
   WHERE a.review=? AND a.reason='expired' AND a.revision=2 AND t.revision=3 AND t.assignee IS NULL`)
      .bind(approval)
      .first("n"),
    27,
  );
  console.log(
    "Local D1 verified 27 expiry releases, repaired 25 grants, and raced renewal against the remaining two",
  );
}
