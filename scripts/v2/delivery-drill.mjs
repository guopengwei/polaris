import assert from "node:assert/strict";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import {
  acceptFixtureNotice,
  chooseDelivery,
  claimNotice,
  reconcileReceipts,
} from "../../app/lib/v2/delivery.server.ts";
import {
  applyCredential,
  dispatchIntent,
  reviewCredential,
  teamInbox,
} from "../../app/lib/v2/team.server.ts";
import { restoreActors } from "./restore-actors.mjs";
import { verifyDelivery } from "./verify-delivery.mjs";

// This runs only against an isolated copy, using new synthetic identities.
export async function exerciseDelivery(db) {
  const counts = () =>
    verifyDelivery(async (sql) => (await db.prepare(sql).all()).results);
  const before = await counts();
  const [patient, nurse, reviewer] = await restoreActors(db, [
    "patient",
    "nurse",
    "reviewer",
  ]);
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(patient.id, patient.id)
    .run();
  await db
    .prepare("INSERT INTO credential_reviewers VALUES(?)")
    .bind(reviewer.id)
    .run();
  await applyCredential(db, nurse, "nurse");
  await reviewCredential(db, reviewer, nurse.id, true);
  await chooseDelivery(db, nurse, true);
  const write = (actor, input) =>
    mutate(db, actor, patient.id, crypto.randomUUID(), input);
  const { id: invitation } = await write(patient, {
    kind: "invite",
    scope: "nurse",
    recipient: nurse.id + "@example.test",
  });
  const { id: team } = await write(nurse, { kind: "accept", invitation });
  const teamCredential = (await readCase(db, patient, patient.id)).members.find(
    (m) => m.id === team,
  ).credential;
  const notify = async () =>
    (
      await write(patient, {
        kind: "checkin",
        critical: true,
        text: "Synthetic",
        team,
        teamCredential,
      })
    ).id;
  const id = await notify();
  await Promise.all(Array.from({ length: 8 }, () => dispatchIntent(db, id)));
  const other = await notify();
  const claim = await claimNotice(db, other, "fixture");
  assert(claim);
  const replies = await Promise.all(
    Array.from({ length: 4 }, () => acceptFixtureNotice(db, other, claim)),
  );
  assert(replies[0] && new Set(replies).size === 1);
  const cancelled = await notify();
  const stale = await claimNotice(db, cancelled, "fixture");
  assert(stale);
  await chooseDelivery(db, nurse, false);
  assert.equal(await acceptFixtureNotice(db, cancelled, stale), null);
  await Promise.all([reconcileReceipts(db), reconcileReceipts(db)]);
  const states = await db
    .prepare(
      "SELECT state FROM notification_intents WHERE id IN (?,?,?) ORDER BY state",
    )
    .bind(id, other, cancelled)
    .all();
  assert.deepEqual(
    states.results.map((r) => r.state),
    ["sent", "sent", "suppressed"],
  );
  const inbox = await teamInbox(db, nurse);
  assert(inbox.length === 3 && inbox.every((r) => r.state === "open"));
  const after = await counts();
  assert.equal(after.attempts - before.attempts, 3);
  assert.equal(after.accepted - before.accepted, 2);
  console.log(
    "Eight concurrent claims, repeated acceptance, lost reply and opt-out passed without acknowledgment",
  );
}
