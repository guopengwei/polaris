// @vitest-environment node
import { expect, it } from "vitest";
import { mutate, readCase, resolveCaseAccess } from "~/lib/v2/care.server";
import { chooseDelivery } from "~/lib/v2/delivery.server";
import { changeFor, hintFor, relayRefreshes } from "~/lib/v2/live.server";
import {
  applyCredential,
  type Discipline,
  repairCoverage,
  reviewCredential,
  teamInbox,
} from "~/lib/v2/team.server";
import { assignedWork } from "~/lib/v2/work.server";
import { fixture } from "./mocks/care-space";

it("rechecks an opaque room reference after hibernation, renewal and session expiry", async () => {
  const { db, mei, lin, sqlite } = await fixture();
  async function grant(key: string) {
    const { id } = await mutate(db, mei, "mei", key, {
      kind: "invite",
      recipient: "lin@example.test",
      scope: "coordinate",
    });
    return (
      await mutate(db, lin, "mei", key, { kind: "accept", invitation: id })
    ).id;
  }
  const first = await grant("one");
  const ref = {
    actor: lin,
    caseId: "mei",
    grant: first,
    scope: "coordinate" as const,
  };
  expect(
    await hintFor(db, structuredClone(ref), { kind: "private", actor: "mei" }),
  ).toBe("skip");
  const ride = await mutate(db, mei, "mei", "ride", {
    kind: "task",
    text: "Visit",
    recipients: [first],
  });
  expect(await hintFor(db, ref, { kind: "task", task: ride.id })).toBe(
    "refresh",
  );
  await mutate(db, mei, "mei", "revoke", { kind: "revoke", grant: first });
  expect(await hintFor(db, ref, null)).toBe("close");
  const next = await grant("two");
  expect((await resolveCaseAccess(db, lin, "mei"))?.grant).toBe(next);
  expect(await hintFor(db, ref, null)).toBe("close");
  expect(
    await hintFor(db, { ...ref, grant: next }, { kind: "task", task: ride.id }),
  ).toBe("skip");
  sqlite.run("update session set expiresAt=0");
  expect(await hintFor(db, { ...ref, grant: next }, null)).toBe("close");
});

it("retains a missed Workflow hint, scopes it to the patient and fences a newer delivery", async () => {
  const { submitted } = await import("./mocks/v2-records");
  const { db, mei, lin, storage, file } = await submitted();
  const invite = await mutate(db, mei, "mei", "i", {
    kind: "invite",
    scope: "coordinate",
    recipient: "lin@example.test",
  });
  const { id: grant } = await mutate(db, lin, "mei", "a", {
    kind: "accept",
    invitation: invite.id,
  });
  const { acceptUpload, completeIngestion } = await import(
    "~/lib/v2/records.server"
  );
  const deliver = async () => {
    throw new Error("room unavailable");
  };
  await relayRefreshes(db, deliver);
  let delivered = 0;
  await relayRefreshes(db, async (caseId, change) => {
    expect(caseId).toBe("mei");
    expect(
      await hintFor(
        db,
        { caseId, grant, actor: lin, scope: "coordinate" },
        change,
      ),
    ).toBe("skip");
    expect(
      await hintFor(
        db,
        { caseId, grant: null, actor: mei, scope: "patient" },
        change,
      ),
    ).toBe("refresh");
    const other = await acceptUpload(db, storage, mei, "mei", "next", file);
    await completeIngestion(db, storage, other.id);
    delivered++;
  });
  await relayRefreshes(db, async () => {
    delivered++;
  });
  await relayRefreshes(db, async () => {
    delivered++;
  });
  expect(delivered).toBe(2);
});

async function professionalCase(scope: Discipline) {
  const f = await fixture();
  const { db, mei, nora, reviewer } = f;
  const decide = async (approve = true) => {
    if (approve) await applyCredential(db, nora, scope);
    return reviewCredential(db, reviewer, nora.id, approve, scope);
  };
  const { id: credential } = await decide();
  const invite = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    recipient: "nora@example.test",
    scope,
  });
  const { id: grant } = await mutate(db, nora, "mei", "join", {
    kind: "accept",
    invitation: invite.id,
  });
  const ref = { caseId: "mei", actor: nora, grant, scope, credential };
  return { ...f, grant, decide, ref };
}

it("separates two nursing assignments with one credential across inbox, mutations and live hints", async () => {
  const { db, mei, kai, nora, ref, decide } = await professionalCase("nurse");
  const invitation = await mutate(db, kai, "kai", "invite", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "nurse",
  });
  const { id: grant } = await mutate(db, nora, "kai", "join-second", {
    kind: "accept",
    invitation: invitation.id,
  });
  const second = { ...ref, grant, caseId: "kai" };
  const share = {
    kind: "checkin",
    teamCredential: ref.credential,
    text: "Same words",
    critical: false,
  } as const;
  const first = await mutate(db, mei, "mei", "first", {
    ...share,
    team: ref.grant,
  });
  const urgent = await mutate(db, kai, "kai", "urgent", {
    ...share,
    team: grant,
    critical: true,
  });
  expect(await teamInbox(db, nora)).toMatchObject([
    { id: urgent.id, patient: "kai", urgent: 1 },
    { id: first.id, patient: "mei", urgent: 0 },
  ]);
  expect(await teamInbox(db, nora, "mei")).toMatchObject([{ id: first.id }]);
  const ack = { kind: "acknowledge", item: urgent.id, revision: 1 } as const;
  await expect(mutate(db, nora, "mei", "wrong", ack)).rejects.toMatchObject({
    status: 404,
  });
  const saved = await mutate(db, nora, "kai", "ack", ack);
  const hint = changeFor(ack, saved.id, nora.id);
  expect(await hintFor(db, ref, hint)).toBe("skip");
  expect(await hintFor(db, second, hint)).toBe("refresh");
  expect(await teamInbox(db, nora, "mei")).toMatchObject([
    { id: first.id, state: "open", revision: 1 },
  ]);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: ref.grant });
  expect(await hintFor(db, ref, hint)).toBe("close");
  expect(await teamInbox(db, nora)).toMatchObject([
    { id: urgent.id, state: "acknowledged" },
  ]);
  const { id: credential } = await decide();
  expect(await hintFor(db, second, hint)).toBe("close");
  expect(await hintFor(db, { ...second, credential }, hint)).toBe("skip");
  expect(await teamInbox(db, nora)).toEqual([]);
});

it.each(["nurse", "physician", "navigator"] as const)(
  "closes the former %s room across a renewal and refreshes only the patient",
  async (scope) => {
    const { db, mei, nora, lin, decide, ref } = await professionalCase(scope);
    const unrelated = await mutate(db, mei, "mei", "other", {
      kind: "invite",
      scope: "view",
      recipient: "lin@example.test",
    });
    const other = await mutate(db, lin, "mei", "other", {
      kind: "accept",
      invitation: unrelated.id,
    });
    expect(await hintFor(db, ref, null)).toBe("skip");
    const { id: credential } = await decide();
    expect(await hintFor(db, structuredClone(ref), null)).toBe("close");
    expect(await hintFor(db, { ...ref, credential }, null)).toBe("skip");
    expect((await resolveCaseAccess(db, nora, "mei"))?.credential).toBe(
      credential,
    );
    const cases: string[] = [];
    await relayRefreshes(db, async (id, change) => {
      cases.push(id);
      expect(
        await hintFor(
          db,
          { caseId: id, actor: mei, grant: null, scope: "patient" },
          change,
        ),
      ).toBe("refresh");
      expect(
        await hintFor(
          db,
          { caseId: id, actor: lin, grant: other.id, scope: "view" },
          change,
        ),
      ).toBe("skip");
    });
    expect(cases).toEqual(["mei"]);
  },
);

it.each(["nurse", "physician", "navigator"] as const)(
  "keeps lost %s identity from restoring work or pending invitations on reverification",
  async (scope) => {
    const { db, mei, nora, kai, grant, sqlite } = await professionalCase(scope);
    const pending = await mutate(db, kai, "kai", "pending", {
      kind: "invite",
      recipient: "nora@example.test",
      scope,
    });
    if (scope === "navigator") {
      const { id: task } = await mutate(db, mei, "mei", "job", {
        kind: "task",
        text: "Transport",
        recipients: [grant],
      });
      await mutate(db, nora, "mei", "take", {
        kind: "claim",
        task,
        revision: 1,
      });
    }
    sqlite.run(
      "UPDATE user SET emailVerified=0 WHERE id='nora';UPDATE user SET emailVerified=1 WHERE id='nora'",
    );
    expect(await resolveCaseAccess(db, nora, "mei")).toBeNull();
    await expect(
      mutate(db, nora, "kai", "join-kai", {
        kind: "accept",
        invitation: pending.id,
      }),
    ).rejects.toMatchObject({ status: 404 });
    expect(await assignedWork(db, nora)).toEqual([]);
    if (scope === "navigator")
      expect((await readCase(db, mei, "mei")).tasks[0]?.assignee).toBeNull();
  },
);

it("keeps a withdrawn staff grant closed on later approval, without affecting a separate family grant", async () => {
  const { db, nora, kai, decide } = await professionalCase("navigator");
  const invite = await mutate(db, kai, "kai", "family", {
    kind: "invite",
    scope: "coordinate",
    recipient: "nora@example.test",
  });
  await mutate(db, nora, "kai", "family", {
    kind: "accept",
    invitation: invite.id,
  });
  await decide(false);
  await decide();
  expect(await resolveCaseAccess(db, nora, "mei")).toBeNull();
  expect((await resolveCaseAccess(db, nora, "kai"))?.scope).toBe("coordinate");
});

it.each([true, false])(
  "ends lapsed nursing access even if scheduled repair runs first (%s)",
  async (repairFirst) => {
    const { db, mei, nora, kai, grant, decide, sqlite, ref } =
      await professionalCase("nurse");
    await chooseDelivery(db, nora, true);
    const { id: item } = await mutate(db, mei, "mei", "log", {
      kind: "checkin",
      text: "Sample",
      critical: true,
      team: grant,
      teamCredential: ref.credential,
    });
    sqlite.run(
      "UPDATE care_invitations SET accepted=unixepoch()-3600 WHERE accepted IS NOT NULL; UPDATE credential_reviews SET recorded=unixepoch()-3700,expires=unixepoch()-100 WHERE subject='nora'",
    );
    expect(await hintFor(db, ref, null)).toBe("close");
    const invite = await mutate(db, kai, "kai", "new", {
      kind: "invite",
      scope: "nurse",
      recipient: "nora@example.test",
    });
    const next = await mutate(db, nora, "kai", "join-new", {
      kind: "accept",
      invitation: invite.id,
    });
    expect(await resolveCaseAccess(db, nora, "kai")).toBeNull();
    if (repairFirst) await repairCoverage(db);
    await decide();
    await repairCoverage(db);
    expect(await resolveCaseAccess(db, nora, "mei")).toBeNull();
    expect((await resolveCaseAccess(db, nora, "kai"))?.grant).toBe(next.id);
    expect(
      await db
        .prepare(
          "SELECT reason,review FROM staff_grant_closures WHERE grant_id=?",
        )
        .bind(grant)
        .first(),
    ).toEqual({ reason: "expired", review: ref.credential });
    expect(
      await db
        .prepare("SELECT state FROM notification_intents WHERE id=?")
        .bind(item)
        .first(),
    ).toEqual({ state: "suppressed" });
    expect((await readCase(db, mei, "mei")).notes[0]?.state).toBe("backup");
    expect(() =>
      sqlite.run(
        "UPDATE care_grants SET revoked=NULL WHERE revoked IS NOT NULL",
      ),
    ).toThrow();
    expect(() => sqlite.run("DELETE FROM staff_grant_closures")).toThrow();
  },
);

it("rolls back withdrawal when its room refresh cannot be recorded", async () => {
  const { db, decide, sqlite, ref } = await professionalCase("physician");
  sqlite.run(
    "CREATE TRIGGER abort_hint BEFORE INSERT ON room_intents BEGIN SELECT RAISE(ABORT,'fixture'); END",
  );
  await expect(decide(false)).rejects.toThrow();
  expect(await hintFor(db, ref, null)).toBe("skip");
  expect(
    await db.prepare("SELECT * FROM staff_grant_closures").first(),
  ).toBeNull();
});

it("upgrades a case reactivated by approval after withdrawal without closing a later invitation", async () => {
  const { default: initSqlJs } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  const files = await loadMigrations("drizzle/v2");
  const target = files.findIndex((f) => f.name === "0040_staff_access.sql");
  expect(target).toBe(40);
  await replayMigrationFiles((sql) => sqlite.exec(sql), files.slice(0, target));
  const { db, mei, nora, kai, reviewer } = await fixture(sqlite);
  const join = async (patient: typeof mei) => {
    const invite = await mutate(db, patient, patient.id, "invite", {
      kind: "invite",
      scope: "navigator",
      recipient: "nora@example.test",
    });
    await mutate(db, nora, patient.id, "join-" + patient.id, {
      kind: "accept",
      invitation: invite.id,
    });
  };
  await applyCredential(db, nora, "navigator");
  await reviewCredential(db, reviewer, nora.id, true, "navigator");
  await join(mei);
  const withdrawn = await reviewCredential(
    db,
    reviewer,
    nora.id,
    false,
    "navigator",
  );
  sqlite.run(
    "UPDATE credential_reviews SET recorded=unixepoch()-60; UPDATE care_invitations SET accepted=unixepoch()-70",
  );
  await join(kai);
  await applyCredential(db, nora, "navigator");
  await reviewCredential(db, reviewer, nora.id, true, "navigator");
  expect((await resolveCaseAccess(db, nora, "mei"))?.scope).toBe("navigator");
  await replayMigrationFiles(
    (sql) => sqlite.exec(sql),
    files.slice(target, target + 1),
  );
  expect(await resolveCaseAccess(db, nora, "mei")).toBeNull();
  expect((await resolveCaseAccess(db, nora, "kai"))?.scope).toBe("navigator");
  expect(
    await db.prepare("SELECT reason,review FROM staff_grant_closures").first(),
  ).toEqual({ reason: "withdrawn", review: withdrawn.id });
});

it("shows only the applicant's own decision, expiry and pending renewal", async () => {
  const { ownCredential } = await import("~/lib/v2/credentials.server");
  const { db, nora, reviewer, sqlite } = await fixture();
  const read = () => ownCredential(db, nora, "nurse");
  expect(await read()).toMatchObject({ status: null, activeUntil: null });
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, false);
  expect(await read()).toMatchObject({ status: "declined", activeUntil: null });
  await applyCredential(db, nora, "nurse");
  const { id: previous } = await reviewCredential(db, reviewer, nora.id, true);
  const { id: application } = await applyCredential(db, nora, "nurse");
  expect(await read()).toEqual({
    status: "active",
    activeUntil: expect.any(Number),
    previous,
    application,
    scope: "nurse",
  });
  await reviewCredential(db, reviewer, nora.id, false);
  expect(await read()).toMatchObject({
    status: "withdrawn",
    application: null,
    activeUntil: null,
  });
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  sqlite.run(
    "UPDATE credential_reviews SET expires=unixepoch() WHERE subject='nora'",
  );
  expect(await read()).toMatchObject({ status: "expired", activeUntil: null });
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='nora'");
  expect(await read()).toBeNull();
});

it("detects a restored staff closure attributed to another subject", async () => {
  const { verifyStaffClosures } = await import(
    "../scripts/v2/verify-evidence.mjs"
  );
  const { db, decide, sqlite } = await professionalCase("navigator");
  const all = async (sql: string) => (await db.prepare(sql).all()).results;
  await decide(false);
  expect(await verifyStaffClosures(all)).toBe(1);
  sqlite.run("UPDATE credential_reviews SET subject='kai' WHERE approved=0");
  await expect(verifyStaffClosures(all)).rejects.toThrow(/staff grant closure/);
});
