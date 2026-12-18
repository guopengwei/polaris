// @vitest-environment node
import { expect, it } from "vitest";
import { mutate, readCase, resolveCaseAccess } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import {
  applyCredential,
  repairCoverage,
  reviewCredential,
  teamInbox,
} from "~/lib/v2/team.server";
import {
  fixture,
  nurseAudience,
  passAcknowledgmentDeadline,
} from "./mocks/care-space";

async function setup(database?: import("sql.js").Database) {
  const f = await fixture(database);
  const { db, mei, nora, kai, reviewer } = f;
  async function assign(person: typeof nora) {
    await applyCredential(db, person, "nurse");
    await reviewCredential(db, reviewer, person.id, true);
    const invitation = await mutate(db, mei, "mei", person.id, {
      kind: "invite",
      recipient: person.id + "@example.test",
      scope: "nurse",
    });
    return (
      await mutate(db, person, "mei", "accept", {
        kind: "accept",
        invitation: invitation.id,
      })
    ).id;
  }
  const team = await assign(nora);
  const grant = await assign(kai);
  const { id: item } = await mutate(db, mei, "mei", "share", {
    kind: "checkin",
    ...(await nurseAudience(db, team)),
    critical: true,
    text: "Shared sample",
  });
  const { id: secret } = await mutate(db, mei, "mei", "private", {
    kind: "checkin",
    critical: true,
    text: "Private sample",
  });
  const credential = await db
    .prepare("select credential from covered_nurses where grant_id=?")
    .bind(grant)
    .first<string>("credential");
  if (!credential) throw new Error("Missing nurse credential");
  const input = {
    kind: "requestBackup",
    item,
    grant,
    credential,
    revision: 1,
    reviewed: true,
  } as const;
  const note = async () =>
    (await readCase(db, mei, "mei")).notes.find((n) => n.id === item);
  async function offer(revision = 1, key = "ask") {
    const command = { ...input, revision };
    const { id: request } = await mutate(db, mei, "mei", key, command);
    const accept = {
      kind: "acceptBackup",
      request,
      item,
      revision: revision + 1,
      reviewed: true,
    } as const;
    return { request, accept, command };
  }
  return { ...f, item, secret, team, grant, input, note, offer };
}

it("offers only an overdue shared entry, retaining the original owner until a verified acceptance", async () => {
  const {
    db,
    sqlite,
    mei,
    kai,
    nora,
    note,
    offer,
    input,
    item,
    secret,
    grant,
  } = await setup();
  await expect(offer()).rejects.toMatchObject({ status: 409 });
  passAcknowledgmentDeadline(sqlite);
  await expect(
    mutate(db, mei, "mei", "private-offer", { ...input, item: secret }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    mutate(db, mei, "mei", "stale", { ...input, credential: "expired" }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    mutate(db, nora, "mei", "impersonate", input),
  ).rejects.toMatchObject({ status: 403 });
  const { request, command, accept } = await offer();
  expect((await offer()).request).toBe(request);
  await expect(offer(2, "again")).rejects.toMatchObject({ status: 409 });
  await repairCoverage(db);
  expect(await note()).toMatchObject({
    state: "overdue",
    assignee: "nora",
    backupName: "kai",
    backupRequest: request,
    revision: 2,
  });
  expect(await teamInbox(db, nora)).toMatchObject([
    { id: item, state: "overdue" },
  ]);
  expect(await teamInbox(db, kai)).toMatchObject([
    {
      id: item,
      state: "backupOffer",
      backupRequest: request,
      text: "Shared sample",
      situation: null,
    },
  ]);
  expect(JSON.stringify(await teamInbox(db, kai))).not.toContain(
    "Private sample",
  );
  const receiver = {
    credential: (await resolveCaseAccess(db, kai, "mei"))?.credential ?? null,
    caseId: "mei",
    grant,
    actor: kai,
    scope: "nurse",
  } as const;
  const hint = changeFor(command, request, mei.id);
  expect(await hintFor(db, receiver, hint)).toBe("refresh");
  await expect(mutate(db, nora, "mei", "wrong", accept)).rejects.toMatchObject({
    status: 404,
  });
  const taken = await mutate(db, kai, "mei", "accept-backup", accept);
  expect(await mutate(db, kai, "mei", "accept-backup", accept)).toEqual(taken);
  expect(await hintFor(db, receiver, hint)).toBe("skip");
  expect(await teamInbox(db, nora)).toEqual([]);
  expect(await note()).toMatchObject({
    state: "acknowledged",
    assignee: "kai",
    backupRequest: null,
  });
  await expect(
    mutate(db, nora, "mei", "late", { kind: "acknowledge", item, revision: 2 }),
  ).rejects.toMatchObject({ status: 404 });
  await mutate(db, kai, "mei", "answer", {
    kind: "respond",
    item,
    revision: 3,
    text: "Reviewed sample",
  });
  expect(await note()).toMatchObject({
    state: "resolved",
    reply: "Reviewed sample",
    repliedBy: "kai",
    repliedAt: expect.any(Number),
  });
});

it("allows a patient to withdraw an offer and fences a competing acknowledgment", async () => {
  const { db, mei, sqlite, kai, nora, note, offer, item } = await setup();
  passAcknowledgmentDeadline(sqlite);
  const first = await offer();
  const cancel = {
    kind: "cancelBackup",
    request: first.request,
    item,
    revision: 2,
  } as const;
  await mutate(db, mei, "mei", "cancel", cancel);
  expect(await teamInbox(db, kai)).toEqual([]);
  await expect(
    mutate(db, kai, "mei", "late", first.accept),
  ).rejects.toMatchObject({ status: 404 });
  const second = await offer(3, "next");
  const outcomes = await Promise.allSettled([
    mutate(db, nora, "mei", "ack", { kind: "acknowledge", item, revision: 4 }),
    mutate(db, kai, "mei", "take", second.accept),
  ]);
  expect(outcomes.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  expect(await note()).toMatchObject({
    state: "acknowledged",
    revision: 5,
    backupRequest: null,
  });
  expect([
    ...(await teamInbox(db, kai)),
    ...(await teamInbox(db, nora)),
  ]).toHaveLength(1);
});

it.each(["revoke", "expire", "archive", "replace", "identity"] as const)(
  "does not revive a backup offer after %s",
  async (loss) => {
    const { db, sqlite, mei, kai, reviewer, offer, team, grant, note } =
      await setup();
    await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: team });
    const { accept } = await offer(2);
    expect(await note()).toMatchObject({
      state: "backup",
      assignee: null,
      backupName: "kai",
    });
    expect(await teamInbox(db, kai)).toMatchObject([
      { state: "backupOffer", assignee: null },
    ]);
    if (loss === "archive") {
      await mutate(db, mei, "mei", "archive", {
        kind: "archive",
        confirmed: true,
        revision: 0,
      });
      await mutate(db, mei, "mei", "restore", {
        kind: "restore",
        confirmed: true,
        revision: 1,
      });
    } else if (loss === "revoke") {
      await mutate(db, mei, "mei", "revoke", { kind: "revoke", grant });
      const inv = await mutate(db, mei, "mei", "renew", {
        kind: "invite",
        recipient: "kai@example.test",
        scope: "nurse",
      });
      await mutate(db, kai, "mei", "renew", {
        kind: "accept",
        invitation: inv.id,
      });
    } else if (loss === "identity") {
      sqlite.run(
        "UPDATE user SET emailVerified=0 WHERE id='kai';UPDATE user SET emailVerified=1 WHERE id='kai'",
      );
    } else if (loss === "expire")
      sqlite.run("UPDATE credential_reviews SET expires=0 WHERE subject='kai'");
    else {
      await applyCredential(db, kai, "nurse");
      await reviewCredential(db, reviewer, kai.id, true);
    }
    expect(await teamInbox(db, kai)).toEqual([]);
    await expect(mutate(db, kai, "mei", "late", accept)).rejects.toMatchObject({
      status: 404,
    });
    expect(await note()).toMatchObject({
      state: "backup",
      backupRequest: null,
    });
  },
);

it("does not transfer a withdrawn sender's internal handoff to a patient-selected replacement", async () => {
  const { db, mei, lin, nora, kai, team, input, reviewer, sqlite } =
    await setup();
  await applyCredential(db, lin, "nurse");
  await reviewCredential(db, reviewer, lin.id, true);
  const inv = await mutate(db, mei, "mei", "invite-lin", {
    kind: "invite",
    scope: "nurse",
    recipient: "lin@example.test",
  });
  const { id: backup } = await mutate(db, lin, "mei", "join", {
    kind: "accept",
    invitation: inv.id,
  });
  const { id: item } = await mutate(db, mei, "mei", "handoff", {
    kind: "checkin",
    critical: true,
    ...(await nurseAudience(db, team, backup)),
    text: "Paired sample",
  });
  await mutate(db, nora, "mei", "ack", {
    kind: "acknowledge",
    item,
    revision: 1,
  });
  const sent = await mutate(db, nora, "mei", "offer", {
    kind: "handoff",
    item,
    revision: 2,
    backup,
    situation: "Restricted SBAR",
    background: "Internal",
    assessment: "Fixture",
    recommendation: "Review",
    reviewed: true,
  });
  const other = {
    actor: kai,
    scope: "nurse",
    caseId: "mei",
    grant: input.grant,
    credential: input.credential,
  } as const;
  const recipient = {
    ...other,
    actor: lin,
    grant: backup,
    credential: (await resolveCaseAccess(db, lin, "mei"))?.credential,
  };
  expect(await hintFor(db, other, { kind: "handoff", offer: sent.id })).toBe(
    "skip",
  );
  expect(
    await hintFor(db, other, { kind: "followUp", item, revision: 2 }),
  ).toBe("skip");
  expect(await teamInbox(db, lin)).toMatchObject([
    { situation: "Restricted SBAR" },
  ]);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: team });
  expect(await teamInbox(db, lin)).toEqual([]);
  const removed = { kind: "membership", grant: team, ended: true } as const;
  expect(await hintFor(db, recipient, removed)).toBe("refresh");
  expect(await hintFor(db, other, removed)).toBe("skip");
  const { id: request } = await mutate(db, mei, "mei", "backup", {
    ...input,
    item,
    revision: 4,
  });
  const accept = {
    kind: "acceptBackup",
    request,
    item,
    revision: 5,
    reviewed: true,
  } as const;
  expect(await teamInbox(db, kai)).toMatchObject([
    { state: "backupOffer", situation: null },
  ]);
  await mutate(db, kai, "mei", "take", accept);
  expect(await teamInbox(db, kai)).toMatchObject([
    { state: "acknowledged", situation: null, backup: null },
  ]);
  expect(await teamInbox(db, lin)).toEqual([]);
  await expect(
    mutate(db, lin, "mei", "resurrect", {
      kind: "takeover",
      item,
      revision: 6,
    }),
  ).rejects.toMatchObject({ status: 409 });
  sqlite.run(
    "UPDATE user SET emailVerified=0 WHERE id='kai';UPDATE user SET emailVerified=1 WHERE id='kai'",
  );
  expect(await teamInbox(db, kai)).toEqual([]);
  expect(
    (await readCase(db, mei, "mei")).notes.find((n) => n.id === item),
  ).toMatchObject({ state: "backup", assignee: null });
});

it("verifies the restored backup history and removes it only on cleared erasure", async () => {
  const { db, mei, kai, sqlite, offer, team } = await setup();
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: team });
  const first = await offer(2);
  await mutate(db, mei, "mei", "cancel", {
    kind: "cancelBackup",
    item: first.accept.item,
    request: first.request,
    revision: 3,
  });
  const { accept } = await offer(4, "second");
  await mutate(db, kai, "mei", "take", accept);
  const { verifyBackupHistory } = await import(
    "../scripts/v2/verify-evidence.mjs"
  );
  const all = async (sql: string) => (await db.prepare(sql).all()).results;
  expect(await verifyBackupHistory(all)).toEqual({
    requested: 2,
    accepted: 1,
    cancelled: 1,
  });
  sqlite.run(
    "SAVEPOINT original; DROP TRIGGER immutable_escalation_update; UPDATE escalation_history SET actor='mei' WHERE revision=6",
  );
  await expect(verifyBackupHistory(all)).rejects.toThrow(/backup/i);
  sqlite.run("ROLLBACK TO original; RELEASE original");
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  await requestErasure(db, mei, "mei");
  expect(await verifyBackupHistory(all)).toMatchObject({ requested: 2 });
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  const storage = {
    list: async () => ({ objects: [], truncated: false }),
  } as unknown as R2Bucket;
  await reconcileErasure(db, storage, "mei");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await all("SELECT 1 FROM backup_requests")).toEqual([]);
  expect(await all("SELECT 1 FROM escalation_history")).toEqual([]);
});

it("upgrades only the current owner and captures new decisions without guessing old assignments", async () => {
  const { default: initSqlJs } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const { verifyEscalations } = await import(
    "../scripts/v2/verify-escalations.mjs"
  );
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  const files = await loadMigrations("drizzle/v2");
  const target = files.findIndex(
    (f) => f.name === "0041_escalation_history.sql",
  );
  expect(target).toBe(41);
  const replay = (start: number, end: number) =>
    replayMigrationFiles((sql) => sqlite.exec(sql), files.slice(start, end));
  await replay(0, target);
  const { db, mei, kai, team, grant, offer, item } = await setup(sqlite);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: team });
  const { accept } = await offer(2);
  await mutate(db, kai, "mei", "take", accept);
  await replay(target, target + 1);
  const all = async (sql: string) => (await db.prepare(sql).all()).results;
  expect(await verifyEscalations(all)).toEqual({
    legacy: 3,
    migrated: 1,
    captured: 0,
  });
  await mutate(db, kai, "mei", "resolve", {
    kind: "respond",
    item,
    revision: 4,
    text: "Reviewed fixture",
  });
  expect(await verifyEscalations(all)).toEqual({
    legacy: 3,
    migrated: 1,
    captured: 1,
  });
  expect(
    await all("SELECT owner FROM escalation_history ORDER BY revision"),
  ).toEqual([null, null, null, grant, grant].map((owner) => ({ owner })));
});
