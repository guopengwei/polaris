import assert from "node:assert/strict";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import { restoreActors } from "./restore-actors.mjs";
import { verifyQuestions } from "./verify-questions.mjs";
import { verifyVisitShares } from "./verify-visits.mjs";

// Exercise the real D1 trigger nesting and transaction boundary at the
// largest supported number of tasks. This runs only on the restore copy.
export async function runVisitDrill(db) {
  const all = async (sql) => (await db.prepare(sql).all()).results;
  const baseline = await verifyVisitShares(all);
  const [patient, reader, first, second] = await restoreActors(db, [
    "patient",
    "reader",
    "first",
    "second",
  ]);
  const caseId = patient.id;
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(caseId, caseId)
    .run();
  const write = (actor, key, body) => mutate(db, actor, caseId, key, body);
  const read = (actor) => readCase(db, actor, caseId);
  async function grant(person, scope) {
    const { id: invitation } = await write(patient, person.id, {
      kind: "invite",
      scope,
      recipient: person.id + "@example.test",
    });
    return (await write(person, "join", { kind: "accept", invitation })).id;
  }
  const family = await grant(reader, "view");
  const a = await grant(first, "coordinate");
  const b = await grant(second, "coordinate");
  const past = (key) =>
    write(patient, key, {
      kind: "visit",
      zone: "America/Los_Angeles",
      at: "2025-01-02T08:00:00-08:00",
      text: "Private details",
    });
  const { id: visit } = await past("past");
  const payload = {
    kind: "shareVisit",
    visit,
    reviewed: true,
    text: "Reviewed 复诊 متابعة",
    recipients: [family],
    tasks: Array.from({ length: 12 }, (_, i) => ({
      text: "Fixture 复诊 متابعة " + i,
      recipients: [i % 2 ? a : b],
    })),
  };
  const publish = () => write(patient, "publish", payload);
  const [one, two] = await Promise.all([publish(), publish()]);
  assert.deepEqual(one, two);
  await assert.rejects(
    write(patient, "publish", { ...payload, text: "Changed" }),
    { status: 409 },
  );
  const expected = {
    summaries: baseline.summaries + 1,
    tasks: baseline.tasks + 12,
  };
  assert.deepEqual(await verifyVisitShares(all), expected);
  for (const [actor, odd] of [
    [first, 1],
    [second, 0],
  ]) {
    const snapshot = await read(actor);
    assert.deepEqual(snapshot.updates, []);
    assert.deepEqual(
      snapshot.tasks.map((t) => t.text).sort(),
      payload.tasks
        .filter((_, i) => i % 2 === odd)
        .map((t) => t.text)
        .sort(),
    );
  }
  const view = await read(reader);
  assert.deepEqual(view.tasks, []);
  assert.equal(view.updates[0].text, payload.text);
  await write(patient, "revoke", { kind: "revoke", grant: a });
  await assert.rejects(read(first), { status: 404 });
  // A stale audience on the very last proposed task must also reject
  // the first eleven and the otherwise valid new summary.
  const next = await past("next");
  const tasks = payload.tasks.map((t, i) => ({
    ...t,
    recipients: [i === 11 ? a : b],
  }));
  await assert.rejects(
    write(patient, "late", { ...payload, visit: next.id, tasks }),
    { status: 409 },
  );
  assert.equal((await read(second)).tasks.length, 6);
  assert.equal((await read(reader)).updates.length, 1);
  assert.deepEqual(await verifyVisitShares(all), expected);
  assert.equal((await all("pragma foreign_key_check")).length, 0);
  console.log(
    "Local D1 12 visit tasks, concurrent retry, separate audiences and revoked final recipient passed",
  );

  const before = await verifyQuestions(all);
  let copied = 0;
  for (let i = 0; i < 10; i++) {
    const text = "Question 问题 سؤال " + i;
    const { id: question } = await write(patient, "question" + i, {
      kind: "question",
      text,
    });
    const post = () =>
      write(patient, "copy" + i, {
        kind: "shareQuestion",
        question,
        reviewed: true,
        confirmed: true,
        text,
        recipients: [family],
      });
    const mark = () =>
      write(patient, "asked" + i, {
        kind: "question",
        text,
        replaces: question,
        asked: true,
      });
    if (i === 0) await post();
    if (i === 1) await mark();
    const [publication, decision] = await Promise.allSettled([post(), mark()]);
    assert.equal(decision.status, "fulfilled");
    if (publication.status === "fulfilled") {
      copied++;
      assert.deepEqual(await post(), publication.value);
    } else {
      assert.equal(publication.reason.status, 409);
      await assert.rejects(post(), { status: 409 });
    }
    assert.equal((await read(reader)).updates.length, 1 + copied);
    assert.deepEqual((await read(second)).updates, []);
  }
  assert(copied >= 1 && copied <= 9);
  assert.deepEqual(await verifyQuestions(all), {
    questions: before.questions + 10,
    revisions: before.revisions + 10,
    copies: before.copies + copied,
  });
  console.log(
    "Local D1 2 ordered question changes and 8 concurrent copy and retirement races passed",
    { copied, blocked: 10 - copied },
  );
}
