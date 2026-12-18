// @vitest-environment node
import { expect, it } from "vitest";
import {
  answerInvitation,
  inbox,
  mutate,
  pendingInvitations,
  readCase,
} from "~/lib/v2/care.server";
import { fixture } from "./mocks/care-space";

it("keeps two pending invitations distinguishable without exposing either case until acceptance", async () => {
  const { db, mei, kai, lin } = await fixture();
  const invite = {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "coordinate",
  } as const;
  const a = await mutate(db, mei, "mei", "one", invite);
  const b = await mutate(db, kai, "kai", "two", invite);
  const { cases, invitations } = await inbox(db, lin);
  expect(cases).toEqual([]);
  expect(invitations).toHaveLength(2);
  for (const { id } of [a, b]) {
    expect(invitations).toContainEqual({
      id,
      scope: "coordinate",
      expires: expect.any(Number),
    });
  }
  await expect(answerInvitation(db, kai, b.id, "accept")).rejects.toMatchObject(
    { status: 404 },
  );
  const accept = () => answerInvitation(db, lin, b.id, "accept");
  const result = await accept();
  expect(result.caseId).toBe("kai");
  expect(await accept()).toEqual(result);
  expect((await inbox(db, lin)).cases.map((c) => c.id)).toEqual(["kai"]);
  await mutate(db, kai, "kai", "revoke", { kind: "revoke", grant: result.id });
  await expect(accept()).rejects.toMatchObject({ status: 404 });
});

it("limits invitations to verified recipients, with a fresh grant after removal", async () => {
  const { db, mei, lin, kai } = await fixture();
  const invite = {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "coordinate",
  } as const;
  const first = await mutate(db, mei, "mei", "one", invite);
  expect(await inbox(db, lin)).toMatchObject({
    cases: [],
    invitations: [{ id: first.id }],
  });
  await expect(readCase(db, lin, "mei")).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, kai, "mei", "two", { kind: "accept", invitation: first.id }),
  ).rejects.toMatchObject({ status: 404 });
  const grant = await mutate(db, lin, "mei", "two", {
    kind: "accept",
    invitation: first.id,
  });
  expect(await readCase(db, lin, "mei")).toMatchObject({
    access: { scope: "coordinate", grant: grant.id },
  });
  await mutate(db, mei, "mei", "three", { kind: "revoke", grant: grant.id });
  await expect(readCase(db, lin, "mei")).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, lin, "mei", "two", { kind: "accept", invitation: first.id }),
  ).rejects.toMatchObject({ status: 404 });
  const next = await mutate(db, mei, "mei", "four", invite);
  const renewed = await mutate(db, lin, "mei", "five", {
    kind: "accept",
    invitation: next.id,
  });
  expect(renewed.id).not.toBe(grant.id);
});

it("lets the patient withdraw only an outstanding invitation and allows an independent new invitation", async () => {
  const { db, mei, lin, kai, sqlite } = await fixture();
  const invite = {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "manage",
  } as const;
  const first = await mutate(db, mei, "mei", "one", invite);
  const list = () => pendingInvitations(db, mei, "mei");
  expect(await list()).toMatchObject([
    { id: first.id, recipient: invite.recipient, scope: "manage" },
  ]);
  expect(await pendingInvitations(db, kai, "mei")).toEqual([]);
  const input = { kind: "withdrawInvite", invitation: first.id } as const;
  await expect(mutate(db, kai, "kai", "wrong", input)).rejects.toMatchObject({
    status: 409,
  });
  await expect(mutate(db, lin, "mei", "no", input)).rejects.toMatchObject({
    status: 404,
  });
  const withdraw = () => mutate(db, mei, "mei", "stop", input);
  sqlite.run(`CREATE TRIGGER prevent_expiry BEFORE UPDATE OF expires ON care_invitations
    BEGIN SELECT RAISE(ABORT,'write_failed'); END`);
  await expect(withdraw()).rejects.toMatchObject({ status: 503 });
  expect((await list()).map((i) => i.id)).toEqual([first.id]);
  expect(
    await db.prepare("SELECT 1 FROM invitation_closures").first(),
  ).toBeNull();
  expect(
    await db
      .prepare("SELECT 1 FROM care_events WHERE kind='withdrawInvite'")
      .first(),
  ).toBeNull();
  sqlite.run("DROP TRIGGER prevent_expiry");
  const receipt = await withdraw();
  expect(await withdraw()).toEqual(receipt);
  expect(await list()).toEqual([]);
  expect((await inbox(db, lin)).invitations).toEqual([]);
  await expect(
    answerInvitation(db, lin, first.id, "accept"),
  ).rejects.toMatchObject({ status: 404 });
  const next = await mutate(db, mei, "mei", "two", invite);
  await answerInvitation(db, lin, next.id, "accept");
  expect((await readCase(db, lin, "mei")).access.scope).toBe("view");
  await expect(
    mutate(db, mei, "mei", "too-late", { ...input, invitation: next.id }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(mutate(db, lin, "mei", "other", input)).rejects.toMatchObject({
    status: 403,
  });
  expect(
    await db.prepare("SELECT count(*) n FROM invitation_closures").first("n"),
  ).toBe(1);
  expect(() => sqlite.run("DELETE FROM invitation_closures")).toThrow();
  expect(() =>
    sqlite.run("UPDATE invitation_closures SET original_expiry=0"),
  ).toThrow();
  expect(() =>
    sqlite.run(
      "UPDATE care_invitations SET expires=unixepoch()+100 WHERE id=?",
      [first.id],
    ),
  ).toThrow();
});

it("records a decline once, checks the verified recipient on replay and leaves other invitations intact", async () => {
  const { db, mei, lin, kai, sqlite } = await fixture();
  const input = {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "view",
  } as const;
  const a = await mutate(db, mei, "mei", "first", input);
  const b = await mutate(db, kai, "kai", "second", input);
  const decline = () => answerInvitation(db, lin, a.id, "declineInvite");
  await expect(
    answerInvitation(db, kai, a.id, "declineInvite"),
  ).rejects.toMatchObject({ status: 404 });
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='lin'");
  await expect(decline()).rejects.toMatchObject({ status: 404 });
  sqlite.run("UPDATE user SET emailVerified=1 WHERE id='lin'");
  const [left, right] = await Promise.all([decline(), decline()]);
  expect(left).toEqual(right);
  await expect(answerInvitation(db, lin, a.id, "accept")).rejects.toMatchObject(
    { status: 404 },
  );
  expect((await inbox(db, lin)).invitations).toMatchObject([{ id: b.id }]);
  expect(
    await db.prepare("SELECT count(*) n FROM care_grants").first("n"),
  ).toBe(0);
  sqlite.run("UPDATE session SET expiresAt=0 WHERE userId='lin'");
  await expect(decline()).rejects.toMatchObject({ status: 404 });
});

it("denies expired invitations, unrelated cases and unconfirmed Manage writes", async () => {
  const { db, mei, lin, kai, sqlite } = await fixture();
  const { id } = await mutate(db, mei, "mei", "one", {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "manage",
  });
  sqlite.run("update care_invitations set expires=0");
  await expect(
    mutate(db, lin, "mei", "two", { kind: "accept", invitation: id }),
  ).rejects.toMatchObject({ status: 404 });
  const next = await mutate(db, mei, "mei", "three", {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "manage",
  });
  const { id: grant } = await mutate(db, lin, "mei", "four", {
    kind: "accept",
    invitation: next.id,
  });
  expect((await readCase(db, lin, "mei")).access.scope).toBe("view");
  await expect(readCase(db, kai, "mei")).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, lin, "mei", "five", { kind: "confirm", grant }),
  ).rejects.toMatchObject({ status: 403 });
  await mutate(db, mei, "mei", "six", { kind: "confirm", grant });
  expect((await readCase(db, lin, "mei")).access.scope).toBe("manage");
});

it("binds the billing owner and three Manage exceptions to a single confirmation and closes downgraded sockets", async () => {
  const f = await fixture();
  const { db, mei, lin } = f;
  const { confirmedManager } = await import("./mocks/care-space");
  const grant = await confirmedManager(f);
  const { requireCaseCapability } = await import("~/lib/v2/care.server");
  const { hintFor } = await import("~/lib/v2/live.server");
  expect(
    await requireCaseCapability(db, lin, "mei", "review.resolve"),
  ).toMatchObject({
    grant,
    billingOwner: lin.id,
    audience: "assigned",
    capabilities: {
      "document.write": true,
      "review.resolve": true,
      "analysis.recover": true,
      "analysis.start": false,
      "fact.attest": false,
      "access.manage": false,
    },
  });
  await mutate(db, mei, "mei", "lower", { kind: "downgrade", grant });
  expect(
    await hintFor(
      db,
      { caseId: "mei", grant, actor: lin, scope: "manage" },
      null,
    ),
  ).toBe("close");
  expect((await readCase(db, lin, "mei")).access.scope).toBe("view");
  await expect(
    requireCaseCapability(db, lin, "mei", "document.write"),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    mutate(db, mei, "mei", "elevate", { kind: "confirm", grant }),
  ).rejects.toMatchObject({ status: 409 });
});

it("keeps aggregate system inspection separate from credential review, cases and private entries", async () => {
  const { db, mei, reviewer, lin, sqlite, nora } = await fixture();
  const { canInspect, inspectHealth } = await import("~/lib/v2/repair.server");
  const { reviewCredential, applyCredential } = await import(
    "~/lib/v2/team.server"
  );
  for (const actor of [reviewer, lin, mei]) {
    expect(await canInspect(db, actor)).toBe(false);
    await expect(inspectHealth(db, actor)).rejects.toMatchObject({
      status: 403,
    });
  }
  sqlite.run("INSERT INTO system_inspectors(actor) VALUES('lin')");
  expect(await canInspect(db, lin)).toBe(true);
  expect(await inbox(db, lin)).toEqual({ cases: [], invitations: [] });
  await expect(readCase(db, lin, "mei")).rejects.toMatchObject({ status: 404 });
  await applyCredential(db, nora, "nurse");
  await expect(reviewCredential(db, lin, nora.id, true)).rejects.toMatchObject({
    status: 403,
  });
  const before = await inspectHealth(db, lin);
  expect(before).toMatchObject({
    unacknowledged: 0,
    unknownSends: 0,
    unsettled: 0,
  });
  expect(
    Object.values(before).every((n) => n === null || typeof n === "number"),
  ).toBe(true);
  await mutate(db, mei, "mei", "private", {
    kind: "checkin",
    text: "private",
    critical: true,
  });
  expect(await inspectHealth(db, lin)).toEqual(before);
  expect(
    (
      await db
        .prepare(
          "SELECT actor,count(*) total FROM system_inspections GROUP BY actor",
        )
        .all()
    ).results,
  ).toEqual([{ actor: "lin", total: 2 }]);
  expect(() => sqlite.run("DELETE FROM system_inspections")).toThrow();
  expect(() =>
    sqlite.run("UPDATE system_inspections SET recorded=0"),
  ).toThrow();
  sqlite.run("UPDATE system_inspectors SET revoked=unixepoch()");
  expect(await canInspect(db, lin)).toBe(false);
  await expect(inspectHealth(db, lin)).rejects.toMatchObject({ status: 403 });
});

it("withholds operational counts on failed audit, unverified actor and expired or mismatched session", async () => {
  const { db, lin, mei, sqlite } = await fixture();
  const { inspectHealth } = await import("~/lib/v2/repair.server");
  sqlite.run("INSERT INTO system_inspectors(actor) VALUES('lin')");
  await expect(
    inspectHealth(db, { id: lin.id, session: mei.session }),
  ).rejects.toMatchObject({ status: 403 });
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='lin'");
  await expect(inspectHealth(db, lin)).rejects.toMatchObject({ status: 403 });
  sqlite.run(
    "UPDATE user SET emailVerified=1 WHERE id='lin'; UPDATE session SET expiresAt=0 WHERE id='lin'",
  );
  await expect(inspectHealth(db, lin)).rejects.toMatchObject({ status: 403 });
  sqlite.run(
    "UPDATE session SET expiresAt=unixepoch()+100 WHERE id='lin'; CREATE TRIGGER audit_failure BEFORE INSERT ON system_inspections BEGIN SELECT RAISE(ABORT,'failure'); END",
  );
  await expect(inspectHealth(db, lin)).rejects.toThrow();
  expect(
    await db.prepare("SELECT 1 FROM system_inspections").first(),
  ).toBeNull();
});

it("requires the original page session for native and scripted writes even after a same-account switch", async () => {
  const { viewTag, matchesView } = await import("~/lib/v2/session.server");
  const initial = await viewTag("first-session");
  const next = await viewTag("second-session");
  expect(initial).not.toBe(next);
  expect(initial).toMatch(/^[0-9a-f]{64}$/);
  const send = (headers: Record<string, string>, body: string) =>
    new Request("http://localhost/settings/delivery", {
      method: "POST",
      headers: { ...headers, "Content-Length": String(body.length) },
      body,
    });
  const form = (body: string) =>
    send({ "Content-Type": "application/x-www-form-urlencoded" }, body);
  for (const write of [
    form("enabled=no&careView=" + initial),
    send({ "X-Care-View": initial, "Content-Type": "application/json" }, "{}"),
  ]) {
    expect(await matchesView(write, initial)).toBe(true);
    expect(await matchesView(write, next)).toBe(false);
    expect(write.bodyUsed).toBe(false);
  }
  for (const write of [
    form("enabled=no"),
    form("careView=" + next + "&careView=" + initial),
    send({ Cookie: "polaris-care-v2.view=" + next }, "{}"),
    send(
      {
        "X-Care-View": initial,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      "careView=" + next,
    ),
  ]) {
    expect(await matchesView(write, next)).toBe(false);
  }
});

it("ends only the selected session, including its room access and previously valid retries", async () => {
  const { db, mei, lin, sqlite } = await fixture();
  const { endSession } = await import("~/lib/v2/session.server");
  const { hintFor } = await import("~/lib/v2/live.server");
  sqlite.run(
    "INSERT INTO session(id,userId,token,expiresAt,createdAt,updatedAt) VALUES('device2','mei','other',unixepoch()+3600,0,0)",
  );
  const other = { ...mei, session: "device2" };
  const post = { kind: "goal", text: "My private goal" } as const;
  await mutate(db, mei, "mei", "key", post);
  const socket = {
    actor: mei,
    caseId: "mei",
    scope: "patient" as const,
    grant: null,
  };
  await endSession(db, { ...lin, session: mei.session });
  expect(await hintFor(db, socket, null)).toBe("skip");
  await endSession(db, mei);
  expect(await hintFor(db, socket, null)).toBe("close");
  expect(await hintFor(db, { ...socket, actor: other }, null)).toBe("skip");
  await expect(mutate(db, mei, "mei", "key", post)).rejects.toMatchObject({
    status: 404,
  });
  await expect(readCase(db, mei, "mei")).rejects.toMatchObject({ status: 404 });
  expect((await readCase(db, other, "mei")).plan[0]?.entry).toEqual(post);
});

it.each(["nurse", "physician", "navigator"] as const)(
  "requires removal before inviting a pending %s as a helper",
  async (scope) => {
    const { db, mei, nora, kai } = await fixture();
    const invite = {
      kind: "invite",
      recipient: "nora@example.test",
      scope: "view",
    } as const;
    const initial = await mutate(db, mei, "mei", "staff", { ...invite, scope });
    const accept = () => answerInvitation(db, nora, initial.id, "accept");
    const original = await accept();
    expect(await accept()).toEqual(original);
    await expect(
      mutate(db, nora, "mei", "different", {
        kind: "accept",
        invitation: initial.id,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(readCase(db, nora, "mei")).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      mutate(db, mei, "mei", "view", { kind: "downgrade", grant: original.id }),
    ).rejects.toMatchObject({ status: 409 });
    const offer = () => mutate(db, mei, "mei", "helper", invite);
    await expect(offer()).rejects.toMatchObject({ status: 409 });
    expect(await pendingInvitations(db, mei, "mei")).toEqual([]);
    expect((await inbox(db, nora)).invitations).toEqual([]);
    const other = await mutate(db, kai, "kai", "independent", invite);
    await mutate(db, mei, "mei", "remove", {
      kind: "revoke",
      grant: original.id,
    });
    expect((await inbox(db, nora)).invitations).toMatchObject([
      { id: other.id },
    ]);
    const fresh = await offer();
    expect(fresh.id).not.toBe(initial.id);
    const renewed = await answerInvitation(db, nora, fresh.id, "accept");
    expect(renewed.id).not.toBe(original.id);
    expect((await readCase(db, nora, "mei")).access).toMatchObject({
      grant: renewed.id,
      scope: "view",
    });
    await expect(
      answerInvitation(db, nora, initial.id, "accept"),
    ).rejects.toMatchObject({ status: 404 });
  },
);

it("expires earlier overlapping invitations on upgrade without revoking the patient’s grant", async () => {
  const { default: initSqlJs } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  const files = await loadMigrations("drizzle/v2");
  const target = files.findIndex(
    (f) => f.name === "0058_invitation_membership.sql",
  );
  expect(target).toBe(58);
  const replay = (start: number, end: number) =>
    replayMigrationFiles((sql) => sqlite.exec(sql), files.slice(start, end));
  await replay(0, target);
  const { db, mei, kai, nora, lin } = await fixture(sqlite);
  const invite = {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "view",
  } as const;
  const existing = async (owner: typeof mei) => {
    const first = await mutate(db, owner, owner.id, "staff", {
      ...invite,
      scope: "physician",
    });
    const grant = await answerInvitation(db, nora, first.id, "accept");
    const duplicate = await mutate(db, owner, owner.id, "helper", invite);
    return { grant: grant.id, duplicate: duplicate.id };
  };
  const current = await existing(mei);
  const removed = await existing(kai);
  await mutate(db, kai, "kai", "remove", {
    kind: "revoke",
    grant: removed.grant,
  });
  const unrelated = await mutate(db, mei, "mei", "lin", {
    ...invite,
    recipient: "lin@example.test",
  });
  await replay(target, target + 1);
  await mutate(db, mei, "mei", "remove", {
    kind: "revoke",
    grant: current.grant,
  });
  for (const { duplicate } of [current, removed]) {
    await expect(
      answerInvitation(db, nora, duplicate, "accept"),
    ).rejects.toMatchObject({ status: 404 });
  }
  expect(
    await db.prepare("SELECT count(*) n FROM care_invitations").first("n"),
  ).toBe(5);
  await answerInvitation(db, lin, unrelated.id, "accept");
  const fresh = await mutate(db, mei, "mei", "fresh", invite);
  await answerInvitation(db, nora, fresh.id, "accept");
});

it("closes an outstanding invitation when the member changes address before removal", async () => {
  const { db, sqlite, mei, nora } = await fixture();
  const invite = {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "coordinate",
  } as const;
  const original = await mutate(db, mei, "mei", "first", invite);
  const { id: grant } = await answerInvitation(db, nora, original.id, "accept");
  const next = await mutate(db, mei, "mei", "second", {
    ...invite,
    recipient: "next@example.test",
  });
  sqlite.run("UPDATE user SET email='next@example.test' WHERE id='nora'");
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
  await expect(
    answerInvitation(db, nora, next.id, "accept"),
  ).rejects.toMatchObject({ status: 404 });
});

it("checks restored invitation and grant decisions against their exact receipts", async () => {
  const { verifyMembershipHistory } = await import(
    "../scripts/v2/invitation-drill.mjs"
  );
  const { db, sqlite, mei, lin } = await fixture();
  const invite = {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "manage",
  } as const;
  const first = await mutate(db, mei, "mei", "initial", invite);
  const { id: grant } = await answerInvitation(db, lin, first.id, "accept");
  await mutate(db, mei, "mei", "confirm", { kind: "confirm", grant });
  const verify = () => verifyMembershipHistory(db);
  await expect(verify()).resolves.toEqual({ issued: 1, accepted: 1 });
  await mutate(db, mei, "mei", "lower", { kind: "downgrade", grant });
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
  const fresh = await mutate(db, mei, "mei", "new", {
    ...invite,
    scope: "coordinate",
  });
  const renewed = await answerInvitation(db, lin, fresh.id, "accept");
  await expect(verify()).resolves.toEqual({ issued: 2, accepted: 2 });
  sqlite.run("SAVEPOINT original");
  for (const change of [
    "UPDATE care_invitations SET recipient='kai@example.test'",
    "UPDATE care_invitations SET accepted=NULL",
    "UPDATE care_invitations SET expires=expires+86400",
    "UPDATE care_events SET actor='kai' WHERE kind='invite'",
    "UPDATE care_events SET digest='wrong' WHERE kind='accept'",
    "UPDATE care_events SET digest='wrong' WHERE kind='confirm'",
    "UPDATE care_events SET digest='wrong' WHERE kind='downgrade'",
    "UPDATE care_events SET digest='wrong' WHERE kind='revoke'",
    "UPDATE care_grants SET member='kai' WHERE revoked IS NOT NULL",
    "UPDATE care_grants SET scope='manage' WHERE revoked IS NULL",
    "UPDATE care_grants SET confirmed=unixepoch() WHERE revoked IS NULL",
  ]) {
    sqlite.run(change);
    await expect(verify(), change).rejects.toThrow();
    sqlite.run("ROLLBACK TO original");
  }
  await mutate(db, mei, "mei", "remove-again", {
    kind: "revoke",
    grant: renewed.id,
  });
  sqlite.run("UPDATE care_grants SET revoked=NULL WHERE scope='coordinate'");
  await expect(verify()).rejects.toThrow();
});

it("distinguishes an archive after expiry from a reopened invitation or grant", async () => {
  const { verifyMembershipHistory } = await import(
    "../scripts/v2/invitation-drill.mjs"
  );
  const { db, sqlite, mei, lin } = await fixture();
  const invite = {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "view",
  } as const;
  const active = await mutate(db, mei, "mei", "initial", invite);
  await answerInvitation(db, lin, active.id, "accept");
  await mutate(db, mei, "mei", "other", {
    ...invite,
    recipient: "nora@example.test",
  });
  sqlite.run(
    "UPDATE care_events SET recorded=recorded-172800 WHERE request_key='other'",
  );
  sqlite.run(
    "UPDATE care_invitations SET expires=expires-172800 WHERE accepted IS NULL",
  );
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
  await expect(verifyMembershipHistory(db)).resolves.toEqual({
    issued: 2,
    accepted: 1,
  });
  sqlite.run("SAVEPOINT archive");
  sqlite.run("UPDATE care_grants SET revoked=NULL");
  await expect(verifyMembershipHistory(db)).rejects.toThrow();
  sqlite.run("ROLLBACK TO archive");
  sqlite.run(
    "UPDATE care_invitations SET expires=unixepoch()+60 WHERE accepted IS NULL",
  );
  await expect(verifyMembershipHistory(db)).rejects.toThrow();
});
