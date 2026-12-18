// @vitest-environment node
import { expect, it } from "vitest";
import { inbox, mutate, readCase } from "~/lib/v2/care.server";
import { fixture } from "./mocks/care-space";

async function family() {
  const f = await fixture();
  const { db, mei, lin, kai } = f;
  async function invite(who: typeof lin) {
    const invite = await mutate(db, mei, "mei", who.id, {
      kind: "invite",
      recipient: `${who.id}@example.test`,
      scope: "coordinate",
    });
    return (
      await mutate(db, who, "mei", "accept", {
        kind: "accept",
        invitation: invite.id,
      })
    ).id;
  }
  return { ...f, brother: await invite(lin), other: await invite(kai) };
}
it("preserves a private urgent entry and retries one separate ride without disclosure", async () => {
  const { db, mei, lin, kai, brother } = await family();
  const before = await readCase(db, lin, "mei");
  const counts = await inbox(db, lin);
  const note = {
    kind: "checkin",
    text: "I cannot breathe",
    critical: false,
  } as const;
  await mutate(db, mei, "mei", "private", note);
  await mutate(db, mei, "mei", "private", note);
  expect(await readCase(db, lin, "mei")).toEqual(before);
  expect(await inbox(db, lin)).toEqual(counts);
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([
    { text: note.text, urgent: 1, alerted: 0 },
  ]);
  const ride = {
    kind: "task" as const,
    text: "Ride on Thursday",
    recipients: [brother],
  };
  const [{ id }, duplicate] = await Promise.all([
    mutate(db, mei, "mei", "ride", ride),
    mutate(db, mei, "mei", "ride", ride),
  ]);
  expect(id).toBe(duplicate.id);
  await expect(
    mutate(db, mei, "mei", "ride", { ...ride, text: "Other" }),
  ).rejects.toMatchObject({ status: 409 });
  expect((await readCase(db, kai, "mei")).tasks).toEqual([]);
  const claim = { kind: "claim", task: id, revision: 1 } as const;
  await expect(mutate(db, kai, "mei", "miss", claim)).rejects.toMatchObject({
    status: 404,
  });
  await mutate(db, lin, "mei", "take", claim);
  await mutate(db, lin, "mei", "take", claim);
  expect((await readCase(db, mei, "mei")).tasks).toMatchObject([
    { assignee: "lin", revision: 2 },
  ]);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: brother });
  await expect(mutate(db, lin, "mei", "take", claim)).rejects.toMatchObject({
    status: 404,
  });
  expect((await readCase(db, mei, "mei")).tasks).toMatchObject([
    { assignee: null, revision: 3 },
  ]);
});

import { loseAcknowledgement } from "./utils/lost-d1-ack";

it("elects one claimant after a lost creation receipt", async () => {
  const { db, mei, lin, kai, brother, other } = await family();
  const lost = loseAcknowledgement(db, /INSERT INTO care_command/);
  const { id } = await mutate(db, mei, "mei", "ride", {
    kind: "task",
    text: "Visit",
    recipients: [brother, other],
  });
  expect(lost.lost).toHaveBeenCalledOnce();
  lost.restore();
  const results = await Promise.allSettled(
    [lin, kai].map((actor) =>
      mutate(db, actor, "mei", "claim", {
        kind: "claim",
        task: id,
        revision: 1,
      }),
    ),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(results.find((r) => r.status === "rejected")?.reason.status).toBe(409);
  expect((await readCase(db, mei, "mei")).tasks).toMatchObject([
    { revision: 2, assignee: expect.stringMatching(/^(lin|kai)$/) },
  ]);
});
it("rolls back a check-in when the safety receipt fails", async () => {
  const { db, mei, sqlite } = await family();
  sqlite.run(
    "CREATE TRIGGER fail_receipt BEFORE INSERT ON safety_receipts BEGIN SELECT RAISE(ABORT,'failed'); END",
  );
  const note = { kind: "checkin", text: "Today", critical: true } as const;
  await expect(mutate(db, mei, "mei", "test", note)).rejects.toMatchObject({
    status: 503,
  });
  expect((await readCase(db, mei, "mei")).notes).toEqual([]);
  sqlite.run("DROP TRIGGER fail_receipt");
  await mutate(db, mei, "mei", "test", note);
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([{ urgent: 1 }]);
});

it("attributes observations, limits replies to the original audience, and sends no other hints", async () => {
  const { db, mei, lin, kai, brother, other } = await family();
  const { hintFor, changeFor } = await import("~/lib/v2/live.server");
  const post = {
    kind: "update",
    text: "Dinner after the visit",
    recipients: [brother],
  } as const;
  const input = { ...post, recipients: [...post.recipients] };
  const { id } = await mutate(db, mei, "mei", "post", input);
  expect((await readCase(db, kai, "mei")).updates).toEqual([]);
  expect(
    await hintFor(
      db,
      { caseId: "mei", scope: "coordinate", actor: kai, grant: other },
      changeFor(input, id, mei.id),
    ),
  ).toBe("skip");
  const reply = {
    kind: "update",
    parent: id,
    recipients: [brother],
    text: "I can bring soup.",
  } as const;
  await expect(
    mutate(db, kai, "mei", "snoop", { ...reply, recipients: [other] }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, lin, "mei", "forward", {
      ...reply,
      recipients: [brother, other],
    }),
  ).rejects.toMatchObject({ status: 409 });
  await mutate(db, lin, "mei", "reply", { ...reply, recipients: [brother] });
  expect((await readCase(db, mei, "mei")).updates).toMatchObject([
    { author: "mei", text: post.text },
    { author: "lin", text: reply.text, parent: id },
  ]);
  await mutate(db, lin, "mei", "observation", {
    kind: "update",
    text: "Ride arranged",
    recipients: [brother],
  });
  await mutate(db, mei, "mei", "lower", { kind: "downgrade", grant: brother });
  expect((await readCase(db, lin, "mei")).updates).toHaveLength(3);
  await expect(mutate(db, lin, "mei", "again", input)).rejects.toMatchObject({
    status: 403,
  });
  await mutate(db, mei, "mei", "revoke", { kind: "revoke", grant: brother });
  const inv = await mutate(db, mei, "mei", "new", {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "coordinate",
  });
  await mutate(db, lin, "mei", "new", { kind: "accept", invitation: inv.id });
  expect((await readCase(db, lin, "mei")).updates).toEqual([]);
});

import { assignedWork, readPage, workPage } from "~/lib/v2/work.server";

it("shows only outstanding personal actions across cases, oldest first, with no private detail", async () => {
  const { db, mei, lin, kai, brother, other, sqlite } = await family();
  const invitation = await mutate(db, kai, "kai", "family", {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "coordinate",
  });
  const grant = await mutate(db, lin, "kai", "second", {
    kind: "accept",
    invitation: invitation.id,
  });
  await mutate(db, mei, "mei", "secret", {
    kind: "checkin",
    text: "Private",
    critical: true,
  });
  await mutate(db, mei, "mei", "other", {
    kind: "task",
    text: "Hidden",
    recipients: [other],
  });
  expect(await assignedWork(db, lin)).toEqual([]);
  const ride = await mutate(db, mei, "mei", "ride", {
    kind: "task",
    text: "Thursday",
    recipients: [brother, other],
  });
  sqlite.run("UPDATE care_events SET recorded=unixepoch()-600 WHERE id=?", [
    ride.id,
  ]);
  const meal = await mutate(db, kai, "kai", "meal", {
    kind: "task",
    text: "Meal",
    recipients: [grant.id],
  });
  expect(await assignedWork(db, lin)).toEqual([
    {
      caseId: "mei",
      patient: "mei",
      target: ride.id,
      action: "claim",
      waitMinutes: 10,
    },
    {
      caseId: "kai",
      patient: "kai",
      target: meal.id,
      action: "claim",
      waitMinutes: 0,
    },
  ]);
  await mutate(db, lin, "mei", "take", {
    kind: "claim",
    task: ride.id,
    revision: 1,
  });
  expect(await assignedWork(db, lin)).toMatchObject([
    { target: ride.id, action: "accepted" },
    { target: meal.id },
  ]);
  expect((await assignedWork(db, kai)).map((row) => row.target)).not.toContain(
    ride.id,
  );
  await mutate(db, mei, "mei", "less", { kind: "downgrade", grant: brother });
  expect(await assignedWork(db, lin)).toMatchObject([{ target: meal.id }]);
  expect(await assignedWork(db, kai)).toContainEqual(
    expect.objectContaining({ target: ride.id, action: "claim" }),
  );
  await mutate(db, kai, "kai", "remove", { kind: "revoke", grant: grant.id });
  const again = await mutate(db, kai, "kai", "again", {
    kind: "invite",
    scope: "coordinate",
    recipient: "lin@example.test",
  });
  await mutate(db, lin, "kai", "again", {
    kind: "accept",
    invitation: again.id,
  });
  expect(await assignedWork(db, lin)).toEqual([]);
  expect(await assignedWork(db, { id: kai.id, session: lin.session })).toEqual(
    [],
  );
  sqlite.run("UPDATE session SET expiresAt=0 WHERE id='kai'");
  expect(await assignedWork(db, kai)).toEqual([]);
});

it("paginates only after filtering out other helpers' work", async () => {
  const { db, mei, lin, kai, other, brother } = await family();
  for (let i = 0; i < 27; i++) {
    await mutate(db, mei, "mei", "request" + i, {
      kind: "task",
      text: "Ride",
      recipients: [i === 0 ? other : brother],
    });
  }
  const first = await assignedWork(db, lin);
  expect(first).toHaveLength(26);
  expect(workPage(first, 1)).toEqual({
    items: first.slice(0, 25),
    more: true,
    page: 1,
  });
  expect(workPage(await assignedWork(db, kai), 1)).toMatchObject({
    more: false,
  });
  expect(readPage("2")).toBe(2);
  for (const invalid of [null, "-1", "1.2", "1e100", "NaN"])
    expect(readPage(invalid)).toBe(1);
  expect(await assignedWork(db, lin, 25)).toEqual(first.slice(25));
});

it("lets only the assignee return or finish a task, and never reopens completed work", async () => {
  const { db, mei, lin, kai, brother, other } = await family();
  const { id: task } = await mutate(db, mei, "mei", "ride", {
    kind: "task",
    text: "Thursday",
    recipients: [brother, other],
  });
  const finish = { kind: "finishTask" as const, task, revision: 2 };
  await mutate(db, lin, "mei", "first", { kind: "claim", task, revision: 1 });
  await expect(mutate(db, kai, "mei", "wrong", finish)).rejects.toMatchObject({
    status: 409,
  });
  const giveBack = { ...finish, kind: "returnTask" as const };
  const first = await mutate(db, lin, "mei", "back", giveBack);
  expect(await mutate(db, lin, "mei", "back", giveBack)).toEqual(first);
  expect((await readCase(db, mei, "mei")).tasks).toMatchObject([
    { assignee: null, revision: 3, completedBy: null },
  ]);
  expect(await assignedWork(db, kai)).toMatchObject([
    { target: task, action: "claim" },
  ]);
  await mutate(db, kai, "mei", "second", { kind: "claim", task, revision: 3 });
  await expect(mutate(db, lin, "mei", "late", finish)).rejects.toMatchObject({
    status: 409,
  });
  const done = { ...finish, revision: 4 };
  const lost = loseAcknowledgement(db, /INSERT INTO care_command/);
  const result = await mutate(db, kai, "mei", "done", done);
  expect(lost.lost).toHaveBeenCalledOnce();
  lost.restore();
  expect(await mutate(db, kai, "mei", "done", done)).toEqual(result);
  expect(await assignedWork(db, kai)).toEqual([]);
  expect(await assignedWork(db, lin)).toEqual([]);
  expect((await readCase(db, lin, "mei")).tasks).toMatchObject([
    {
      assignee: null,
      completedBy: "kai",
      completedAt: expect.any(Number),
      revision: 5,
    },
  ]);
  await mutate(db, mei, "mei", "revoke", { kind: "revoke", grant: other });
  expect((await readCase(db, mei, "mei")).tasks).toMatchObject([
    { completedBy: "kai", revision: 5 },
  ]);
  await expect(
    mutate(db, lin, "mei", "stale", { kind: "claim", task, revision: 5 }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(mutate(db, kai, "mei", "done", done)).rejects.toMatchObject({
    status: 404,
  });
  expect(
    await db.prepare("SELECT count(*) n FROM task_outcomes").first("n"),
  ).toBe(2);
});

it("fails a competing completion and return atomically and denies hidden cross-case actions", async () => {
  const { db, mei, lin, kai, brother } = await family();
  const { id: task } = await mutate(db, mei, "mei", "ride", {
    kind: "task",
    text: "Ride",
    recipients: [brother],
  });
  await mutate(db, lin, "mei", "first", { kind: "claim", task, revision: 1 });
  const finish = { kind: "finishTask" as const, task, revision: 2 };
  await expect(mutate(db, kai, "mei", "hidden", finish)).rejects.toMatchObject({
    status: 404,
  });
  await expect(mutate(db, lin, "kai", "other", finish)).rejects.toMatchObject({
    status: 404,
  });
  const results = await Promise.allSettled([
    mutate(db, lin, "mei", "finish", finish),
    mutate(db, lin, "mei", "return", { ...finish, kind: "returnTask" }),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(results.find((r) => r.status === "rejected")?.reason.status).toBe(409);
  expect(
    await db
      .prepare(
        "SELECT count(*) FROM care_events WHERE kind IN ('returnTask','finishTask')",
      )
      .first("count(*)"),
  ).toBe(1);
});

it("looks up a private check-in without replaying it or revealing any other event", async () => {
  const { db, mei, kai, lin, sqlite } = await family();
  const { checkInReceipt } = await import("~/lib/v2/checkin.server");
  const key = crypto.randomUUID();
  const find = () => checkInReceipt(db, mei, "mei", key);
  expect(await find()).toBeNull();
  const result = await mutate(db, mei, "mei", key, {
    kind: "checkin",
    text: "Private sample",
    critical: true,
  });
  const count = () =>
    db.prepare("SELECT count(*) n FROM care_events").first("n");
  const before = await count();
  for (let i = 0; i < 2; i++)
    expect(await find()).toEqual({ id: result.id, shared: false });
  expect(await count()).toBe(before);
  expect(await checkInReceipt(db, kai, "kai", key)).toBeNull();
  expect(await checkInReceipt(db, mei, "mei", lin.id)).toBeNull();
  for (const who of [lin, kai, { id: mei.id, session: lin.session }])
    await expect(checkInReceipt(db, who, "mei", key)).rejects.toMatchObject({
      status: 404,
    });
  await expect(checkInReceipt(db, mei, "other", key)).rejects.toMatchObject({
    status: 404,
  });
  sqlite.run("UPDATE session SET expiresAt=0 WHERE id='mei'");
  await expect(find()).rejects.toMatchObject({ status: 404 });
});

it("never confirms a log without its safety receipt and hides it while archived", async () => {
  const { db, mei, sqlite } = await fixture();
  const { checkInReceipt } = await import("~/lib/v2/checkin.server");
  const input = {
    kind: "checkin",
    text: "Private sample",
    critical: false,
  } as const;
  await mutate(db, mei, "mei", "sample", input);
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  await expect(checkInReceipt(db, mei, "mei", "sample")).rejects.toMatchObject({
    status: 404,
  });
  await mutate(db, mei, "mei", "undo", {
    kind: "restore",
    confirmed: true,
    revision: 1,
  });
  sqlite.run("DELETE FROM safety_receipts");
  expect(await checkInReceipt(db, mei, "mei", "sample")).toBeNull();
});

it.each(["primary", "backup"] as const)(
  "pins the %s approval in a reviewed check-in and reconciles a lost shared response after revocation",
  async (changed) => {
    const { db, mei, nora, kai, reviewer } = await fixture();
    const { applyCredential, reviewCredential } = await import(
      "~/lib/v2/team.server"
    );
    const approve = async (who: typeof nora) => {
      await applyCredential(db, who, "nurse");
      return (await reviewCredential(db, reviewer, who.id, true)).id;
    };
    const join = async (who: typeof nora) => {
      const { id: invitation } = await mutate(db, mei, "mei", who.id, {
        kind: "invite",
        scope: "nurse",
        recipient: who.id + "@example.test",
      });
      return (
        await mutate(db, who, "mei", "join", { kind: "accept", invitation })
      ).id;
    };
    const input = {
      kind: "checkin" as const,
      text: "Sample",
      critical: true,
      team: await join(nora),
      teamCredential: await approve(nora),
      backup: await join(kai),
      backupCredential: await approve(kai),
    };
    const updated = await approve(changed === "primary" ? nora : kai);
    await expect(mutate(db, mei, "mei", "sample", input)).rejects.toMatchObject(
      { status: 409 },
    );
    expect((await readCase(db, mei, "mei")).notes).toEqual([]);
    expect(
      await db
        .prepare("SELECT count(*) n FROM notification_intents")
        .first("n"),
    ).toBe(0);
    const reviewed = {
      ...input,
      [changed === "primary" ? "teamCredential" : "backupCredential"]: updated,
    };
    const result = await mutate(db, mei, "mei", "sample", reviewed);
    await mutate(db, mei, "mei", "stop", { kind: "revoke", grant: input.team });
    const { checkInReceipt } = await import("~/lib/v2/checkin.server");
    expect(await checkInReceipt(db, mei, "mei", "sample")).toEqual({
      id: result.id,
      shared: true,
    });
    expect((await readCase(db, mei, "mei")).notes[0]?.state).toBe("backup");
    expect(await mutate(db, mei, "mei", "sample", reviewed)).toEqual(result);
    await expect(
      checkInReceipt(db, nora, "mei", "sample"),
    ).rejects.toMatchObject({ status: 404 });
  },
);

it("detects a restore that lost a safety receipt, changed its audience or skipped a clinical transition", async () => {
  const { verifyCheckIns } = await import("../scripts/v2/verify-evidence.mjs");
  const { db, mei, nora, reviewer, sqlite } = await fixture();
  const { reviewCredential, applyCredential } = await import(
    "~/lib/v2/team.server"
  );
  await applyCredential(db, nora, "nurse");
  const { id: teamCredential } = await reviewCredential(
    db,
    reviewer,
    nora.id,
    true,
  );
  const { id: invitation } = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    scope: "nurse",
    recipient: "nora@example.test",
  });
  const { id: team } = await mutate(db, nora, "mei", "join", {
    kind: "accept",
    invitation,
  });
  const entry = { kind: "checkin" as const, text: "Sample", critical: true };
  await mutate(db, mei, "mei", "personal", entry);
  const { id: item } = await mutate(db, mei, "mei", "clinical", {
    ...entry,
    team,
    teamCredential,
  });
  await mutate(db, nora, "mei", "ack", {
    kind: "acknowledge",
    item,
    revision: 1,
  });
  const check = () =>
    verifyCheckIns(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  expect(await check()).toEqual({ personal: 1, shared: 1 });
  for (const sql of [
    "DELETE FROM safety_receipts WHERE alerted=0",
    "UPDATE safety_receipts SET alerted=1",
    "UPDATE safety_receipts SET urgent=0",
    "DELETE FROM notification_intents",
    "DROP TRIGGER immutable_escalation_delete; DELETE FROM escalation_history WHERE revision=1",
    "DROP TRIGGER immutable_escalation_update; UPDATE escalation_history SET state='resolved' WHERE revision=2",
  ]) {
    sqlite.run("SAVEPOINT original; " + sql);
    await expect(check()).rejects.toThrow(/check-in/);
    sqlite.run("ROLLBACK TO original; RELEASE original");
  }
});
