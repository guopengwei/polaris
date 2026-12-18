import assert from "node:assert/strict";
import {
  mutate,
  readCase,
  resolveCaseAccess,
} from "../../app/lib/v2/care.server.ts";
import { hintFor, relayTaskRefreshes } from "../../app/lib/v2/live.server.ts";
import { assignedWork } from "../../app/lib/v2/work.server.ts";
import { restoreActors } from "./restore-actors.mjs";

// Local disposable copies only. The outcome receipt, not the order in which
// clients receive responses, distinguishes completion from a released claim.
export async function runTaskRaces(db) {
  const [patient, first, second, other] = await restoreActors(db, [
    "patient",
    "first",
    "second",
    "other",
  ]);
  const c = patient.id;
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(c, c)
    .run();
  const write = (actor, input) =>
    mutate(db, actor, c, crypto.randomUUID(), input);
  const grant = async (actor) => {
    const { id: invitation } = await write(patient, {
      kind: "invite",
      scope: "coordinate",
      recipient: actor.id + "@example.test",
    });
    return (await write(actor, { kind: "accept", invitation })).id;
  };
  const recipients = [await grant(first), await grant(second)];
  await grant(other);
  const verified = (value) =>
    db
      .prepare("UPDATE user SET emailVerified=? WHERE id=?")
      .bind(value, first.id)
      .run();
  let completed = 0;
  for (let i = 0; i < 12; i++) {
    const { id: task } = await write(patient, {
      kind: "task",
      text: "Sample request",
      recipients,
    });
    await write(first, { kind: "claim", task, revision: 1 });
    const finish = () =>
      write(first, { kind: "finishTask", task, revision: 2 });
    if (i === 0) await finish();
    if (i === 1) await verified(0);
    const [result, loss] = await Promise.allSettled([finish(), verified(0)]);
    assert.equal(loss.status, "fulfilled");
    if (result.status === "rejected")
      assert.ok([404, 409].includes(result.reason.status));
    const current = async () =>
      (await readCase(db, patient, c)).tasks.find((row) => row.id === task);
    const state = await current();
    assert.equal(state.revision, 3);
    assert.equal(state.assignee, null);
    assert.equal(state.audience, second.id);
    assert.deepEqual((await readCase(db, other, c)).tasks, []);
    await assert.rejects(
      write(patient, { kind: "task", text: "Late", recipients }),
      { status: 409 },
    );
    const work = await assignedWork(db, second);
    const releases = await db
      .prepare(
        "SELECT revision,grant_id,reason FROM task_releases WHERE task=?",
      )
      .bind(task)
      .all();
    assert.deepEqual(
      releases.results,
      state.completedBy === null
        ? [{ revision: 2, grant_id: recipients[0], reason: "identity" }]
        : [],
    );
    await verified(1);
    if (state.completedBy !== null) {
      completed++;
      assert.equal(state.completedBy, first.id);
      assert.deepEqual(work, []);
      await assert.rejects(
        write(second, { kind: "claim", task, revision: 3 }),
        { status: 409 },
      );
    } else {
      assert.deepEqual(
        work.map((w) => w.target),
        [task],
      );
      await write(second, { kind: "claim", task, revision: 3 });
      await write(second, { kind: "finishTask", task, revision: 4 });
    }
    await assert.rejects(finish(), { status: 409 });
    assert.equal(
      await db
        .prepare(
          "SELECT count(*) n FROM task_outcomes WHERE task=? AND finished=1",
        )
        .bind(task)
        .first("n"),
      1,
    );
  }
  assert(completed > 0 && completed < 12);
  const visible = async (actor) => ({
    caseId: c,
    actor,
    ...(await resolveCaseAccess(db, actor, c)),
  });
  const coReader = await visible(second);
  const hidden = await visible(other);
  const refreshed = new Set();
  const pending = () =>
    db
      .prepare("SELECT count(*) n FROM task_refreshes WHERE case_id=?")
      .bind(c)
      .first("n");
  assert.equal(await pending(), 12);
  for (let batch = 0; batch < 10 && (await pending()); batch++) {
    let count = 0;
    await relayTaskRefreshes(db, async (caseId, change) => {
      count++;
      if (caseId !== c) return;
      assert.equal(await hintFor(db, coReader, change), "refresh");
      assert.equal(await hintFor(db, hidden, change), "skip");
      refreshed.add(change.task);
    });
    assert(count <= 10);
  }
  assert.equal(refreshed.size, 12);
  assert.equal(await pending(), 0);
  console.log(
    "Local D1 two ordered and ten concurrent task completions against verification loss passed",
    { completed, released: 12 - completed },
  );
}
