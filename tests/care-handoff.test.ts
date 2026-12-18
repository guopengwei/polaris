// @vitest-environment node

import { expect, it } from "vitest";
import { mutate, readCase, resolveCaseAccess } from "~/lib/v2/care.server";
import { commandDigest } from "~/lib/v2/command-digest";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import {
  applyCredential,
  reviewCredential,
  teamInbox,
} from "~/lib/v2/team.server";
import { fixture, nurseAudience } from "./mocks/care-space";

async function pendingHandoff(database?: import("sql.js").Database) {
  const { db, mei, nora, kai, reviewer, sqlite } = await fixture(database);
  async function assign(person: typeof nora) {
    await applyCredential(db, person, "nurse");
    await reviewCredential(db, reviewer, person.id, true);
    const invite = await mutate(db, mei, "mei", person.id, {
      kind: "invite",
      scope: "nurse",
      recipient: `${person.id}@example.test`,
    });
    return (
      await mutate(db, person, "mei", "accept", {
        kind: "accept",
        invitation: invite.id,
      })
    ).id;
  }
  const team = await assign(nora);
  const backup = await assign(kai);
  const audience = await nurseAudience(db, team, backup);
  const { id: item } = await mutate(db, mei, "mei", "report", {
    kind: "checkin",
    ...audience,
    text: "Fixture observation",
    critical: true,
  });
  await mutate(db, nora, "mei", "ack", {
    kind: "acknowledge",
    item,
    revision: 1,
  });
  if (!database) expect(await teamInbox(db, kai)).toEqual([]);
  const input = {
    kind: "handoff",
    item,
    revision: 2,
    backup,
    situation: "Observed",
    background: "Fixture",
    assessment: "Review",
    recommendation: "Call",
    reviewed: true,
  } as const;
  await expect(
    mutate(db, nora, "mei", "wrong", { ...input, backup: team }),
  ).rejects.toMatchObject({ status: 409 });
  const offer = await mutate(db, nora, "mei", "offer", input);
  return {
    db,
    mei,
    nora,
    kai,
    reviewer,
    sqlite,
    item,
    offer,
    input,
    audience,
    team,
    backup,
  };
}

it("withholds damaged offers, refresh hints and responsibility transfers", async () => {
  const { db, kai, nora, sqlite, item, offer, backup, audience } =
    await pendingHandoff();
  const receiver = {
    actor: kai,
    caseId: "mei",
    scope: "nurse",
    grant: backup,
    credential: audience.backupCredential,
  } as const;
  const accept = () =>
    mutate(db, kai, "mei", "take", { kind: "takeover", item, revision: 3 });
  const alter =
    "UPDATE care_transfers SET handoff=json_set(handoff,'$.situation','Changed')";
  for (const damage of [
    alter,
    "UPDATE care_transfers SET handoff='{'",
    "UPDATE care_events SET recorded=0 WHERE kind='handoff'",
    "UPDATE care_events SET actor='kai' WHERE kind='handoff'",
    "UPDATE care_events SET digest='invalid' WHERE kind='handoff'",
  ]) {
    sqlite.run(`SAVEPOINT original; ${damage}`);
    expect(await teamInbox(db, kai)).toEqual([]);
    expect(await teamInbox(db, kai, "mei")).toEqual([]);
    expect(
      await hintFor(db, receiver, { kind: "handoff", offer: offer.id }),
    ).toBe("skip");
    expect(await teamInbox(db, nora)).toMatchObject([
      {
        id: item,
        text: "Fixture observation",
        handoffStatus: "unverified",
        situation: null,
        offeredBy: null,
        backupName: null,
      },
    ]);
    await expect(accept()).rejects.toMatchObject({ status: 409 });
    sqlite.run("ROLLBACK TO original; RELEASE original");
  }
  const prepare = db.prepare.bind(db);
  db.prepare = (sql: string) => {
    if (sql.includes("INSERT INTO care_command")) sqlite.run(alter);
    return prepare(sql);
  };
  await expect(accept()).rejects.toMatchObject({ status: 409 });
  expect(
    await prepare("SELECT 1 FROM care_events WHERE kind='takeover'").first(),
  ).toBeNull();
  expect(await teamInbox(db, nora)).toMatchObject([
    { id: item, revision: 3, state: "acknowledged" },
  ]);
});

it("counts only verified offers toward the next page and keeps receipt data private", async () => {
  const { db, kai, mei, sqlite, item, offer, team, backup, audience } =
    await pendingHandoff();
  const [original] = await teamInbox(db, kai);
  const serialized = JSON.stringify(original);
  for (const value of [
    offer.id,
    team,
    backup,
    audience.teamCredential,
    audience.backupCredential,
    "Digest",
    'handoff"',
  ]) {
    expect(serialized).not.toContain(value);
  }
  sqlite.run("UPDATE care_events SET digest='damaged' WHERE kind='handoff'");
  const ids = [];
  const primary = await nurseAudience(db, backup);
  for (let index = 0; index < 26; index++) {
    const { id } = await mutate(db, mei, "mei", `log-${index}`, {
      kind: "checkin",
      ...primary,
      text: `Shared ${index}`,
      critical: false,
    });
    ids.push(id);
  }
  const page = await teamInbox(db, kai);
  expect(page).toHaveLength(26);
  expect(page.map((row) => row.id)).not.toContain(item);
  expect(page.map((row) => row.id).sort()).toEqual(ids.sort());
  expect((await teamInbox(db, kai, null, 25)).map((row) => row.id)).toEqual(
    page.slice(25).map((row) => row.id),
  );
});

it("retains only provable handoff attribution across upgrade and sender removal", async () => {
  const { default: init } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const SQL = await init();
  const sqlite = new SQL.Database();
  const files = await loadMigrations("drizzle/v2");
  const index = files.findIndex(
    (file) => file.name === "0041_escalation_history.sql",
  );
  expect(index).toBe(41);
  const replay = (start: number, end: number) =>
    replayMigrationFiles((sql) => sqlite.exec(sql), files.slice(start, end));
  await replay(0, index);
  const { db, kai, nora, mei, item, team } = await pendingHandoff(sqlite);
  // Before migration 0041 the trigger replaced the sender's assignment.
  // Retain the new owner's check-in, without guessing the earlier grant.
  const accept = { kind: "takeover", item, revision: 3 } as const;
  sqlite.run("SAVEPOINT earlier");
  sqlite.run(
    "INSERT INTO care_command(id,case_id,actor,session_id,request_key,kind,digest,input) VALUES(?,?,?,?,?,?,?,?)",
    [
      crypto.randomUUID(),
      "mei",
      kai.id,
      kai.session,
      "old-take",
      accept.kind,
      await commandDigest(accept),
      JSON.stringify(accept),
    ],
  );
  await replay(index, index + 1);
  expect(await teamInbox(db, kai)).toMatchObject([
    {
      id: item,
      state: "acknowledged",
      assignee: "kai",
      handoffStatus: "unverified",
      situation: null,
      offeredBy: null,
      acceptedAt: null,
    },
  ]);
  sqlite.run("ROLLBACK TO earlier; RELEASE earlier");
  // If the offer is still pending, the original assignment can be saved.
  await replay(index, files.length);
  expect(await teamInbox(db, kai)).toMatchObject([
    { id: item, offeredBy: "nora", state: "offered" },
  ]);
  await mutate(db, kai, "mei", "take", accept);
  await mutate(db, mei, "mei", "remove-sender", {
    kind: "revoke",
    grant: team,
  });
  expect(await teamInbox(db, nora)).toEqual([]);
  expect(await teamInbox(db, kai)).toMatchObject([
    {
      id: item,
      offeredBy: "nora",
      acceptedAt: expect.any(Number),
      situation: "Observed",
    },
  ]);
});

it.each([true, false])(
  "keeps responsibility until an authorized SBAR handoff is accepted (revoked %s)",
  async (revoke) => {
    const {
      db,
      mei,
      nora,
      kai,
      reviewer,
      sqlite,
      item,
      offer,
      input,
      audience,
      team,
      backup,
    } = await pendingHandoff();
    const hint = changeFor(input, offer.id, nora.id);
    const primary = {
      actor: nora,
      scope: "nurse",
      caseId: "mei",
      grant: team,
      credential: audience.teamCredential,
    } as const;
    expect(await hintFor(db, primary, hint)).toBe("refresh");
    const receiver = {
      credential: (await resolveCaseAccess(db, kai, "mei"))?.credential ?? null,
      actor: kai,
      caseId: "mei",
      scope: "nurse",
      grant: backup,
    } as const;
    expect(
      await hintFor(
        db,
        { actor: mei, caseId: "mei", scope: "patient", grant: null },
        hint,
      ),
    ).toBe("skip");
    expect(await hintFor(db, receiver, hint)).toBe("refresh");
    expect(await teamInbox(db, nora)).toMatchObject([
      {
        id: item,
        state: "acknowledged",
        revision: 3,
        handoffStatus: "pending",
        backupName: "kai",
      },
    ]);
    expect(await teamInbox(db, kai)).toMatchObject([
      {
        id: item,
        state: "offered",
        revision: 3,
        handoffStatus: "pending",
        situation: "Observed",
        offeredBy: "nora",
        offeredAt: expect.any(Number),
        acceptedAt: null,
      },
    ]);
    expect(JSON.stringify(await readCase(db, mei, "mei"))).not.toContain(
      "Observed",
    );
    expect((await readCase(db, mei, "mei")).notes).toMatchObject([
      { state: "acknowledged", assignee: "nora", due: null },
    ]);
    const { verifyEscalations } = await import(
      "../scripts/v2/verify-escalations.mjs"
    );
    const verify = () =>
      verifyEscalations(
        async (sql: string) => (await db.prepare(sql).all()).results,
      );
    const history = async () =>
      (
        await db
          .prepare(
            "SELECT owner,credential,due,coverage,rule_version,origin,transfer_event FROM escalation_history ORDER BY revision",
          )
          .all()
      ).results;
    const sender = {
      owner: team,
      credential: audience.teamCredential,
      due: expect.any(Number),
      coverage: "synthetic-drill",
      rule_version: "acute-risk-v1",
      origin: "captured",
      transfer_event: null,
    };
    const sent = [sender, sender, { ...sender, transfer_event: offer.id }];
    expect(await history()).toEqual(sent);
    expect(await verify()).toEqual({ captured: 3, migrated: 0, legacy: 0 });
    expect(() => sqlite.run("UPDATE escalation_history SET due=0")).toThrow(
      /immutable/,
    );
    expect(() => sqlite.run("DELETE FROM escalation_history")).toThrow(
      /immutable/,
    );
    expect(() =>
      sqlite.run(
        "UPDATE care_escalations SET owner=(SELECT recipient FROM care_transfers)",
      ),
    ).toThrow(/revision/);
    const accept = { kind: "takeover", item, revision: 3 } as const;
    if (revoke) {
      await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: backup });
      expect(await hintFor(db, receiver, hint)).toBe("close");
      expect(
        await hintFor(db, primary, {
          kind: "membership",
          grant: backup,
          ended: true,
        }),
      ).toBe("refresh");
      expect(await teamInbox(db, kai)).toEqual([]);
      await expect(
        mutate(db, kai, "mei", "take", accept),
      ).rejects.toMatchObject({ status: 404 });
      expect(await teamInbox(db, nora)).toMatchObject([
        { id: item, handoffStatus: "unavailable", backupName: null },
      ]);
      sqlite.run(
        "UPDATE credential_reviews SET expires=0 WHERE subject='nora'",
      );
      expect((await readCase(db, mei, "mei")).notes).toMatchObject([
        { state: "backup", assignee: null, due: null },
      ]);
    } else {
      const receipt = await mutate(db, kai, "mei", "take", accept);
      await mutate(db, kai, "mei", "take", accept);
      const moved = changeFor(accept, receipt.id, kai.id);
      expect(await hintFor(db, primary, moved)).toBe("refresh");
      expect(await hintFor(db, receiver, moved)).toBe("refresh");
      expect(await history()).toEqual([
        ...sent,
        {
          ...sender,
          owner: backup,
          credential: audience.backupCredential,
          transfer_event: receipt.id,
        },
      ]);
      expect(await verify()).toMatchObject({ captured: 4 });
      // Simulate damaged offline copies with the write protections removed.
      for (const corruption of [
        "UPDATE escalation_history SET owner=(SELECT recipient FROM care_transfers),credential=(SELECT credential FROM care_transfers) WHERE revision=3",
        "UPDATE escalation_history SET actor='kai' WHERE revision=2",
        "UPDATE escalation_history SET rule_version='unknown' WHERE revision=1",
        "UPDATE escalation_history SET transfer_event=NULL WHERE revision=4",
        "UPDATE escalation_history SET due=0 WHERE revision=4",
        "UPDATE escalation_history SET origin='legacy' WHERE revision=2",
        "UPDATE care_transfers SET accepted=NULL",
        "UPDATE care_transfers SET handoff=json_set(handoff,'$.situation','Changed')",
        "UPDATE care_events SET digest='damaged' WHERE kind='takeover'",
        "UPDATE care_events SET recorded=0 WHERE kind='handoff'",
        "UPDATE care_events SET recorded=0 WHERE kind='takeover'",
        "UPDATE care_transfers SET credential=(SELECT credential FROM escalation_history WHERE revision=1)",
      ]) {
        sqlite.run(
          "SAVEPOINT original; DROP TRIGGER immutable_escalation_update; " +
            corruption,
        );
        await expect(verify()).rejects.toThrow(/escalation/i);
        if (
          corruption.startsWith("UPDATE care_events") ||
          corruption.startsWith("UPDATE care_transfers")
        ) {
          expect(await teamInbox(db, kai)).toMatchObject([
            {
              id: item,
              handoffStatus: "unverified",
              situation: null,
              offeredBy: null,
              acceptedAt: null,
            },
          ]);
        }
        sqlite.run("ROLLBACK TO original; RELEASE original");
      }
      expect(await hintFor(db, receiver, hint)).toBe("skip");
      expect(await teamInbox(db, nora)).toEqual([]);
      expect((await readCase(db, mei, "mei")).notes).toMatchObject([
        { state: "acknowledged", assignee: "kai", due: null },
      ]);
      expect(await teamInbox(db, kai)).toMatchObject([
        {
          id: item,
          state: "acknowledged",
          revision: 4,
          handoffStatus: "accepted",
          offeredBy: "nora",
          offeredAt: expect.any(Number),
          acceptedAt: expect.any(Number),
        },
      ]);
      await expect(
        mutate(db, nora, "mei", "reply", {
          kind: "respond",
          item,
          revision: 4,
          text: "late",
        }),
      ).rejects.toMatchObject({ status: 404 });
      const reply = {
        kind: "respond",
        item,
        revision: 4,
        text: "Reviewed",
      } as const;
      const closed = await mutate(db, kai, "mei", "done", reply);
      const read = async () => (await readCase(db, mei, "mei")).notes;
      const reviewed = await read();
      expect(reviewed).toMatchObject([
        {
          id: item,
          reply: reply.text,
          repliedBy: kai.id,
          repliedAt: expect.any(Number),
          assignee: null,
        },
      ]);
      expect(JSON.stringify(reviewed)).not.toContain("Observed");
      expect((await readCase(db, nora, "mei")).notes).toEqual([]);
      expect(await verify()).toMatchObject({ captured: 5 });
      for (const corruption of [
        "UPDATE care_escalations SET reply='Edited after review'",
        "UPDATE care_events SET digest='edited' WHERE kind='respond'",
        "UPDATE care_events SET actor='nora' WHERE kind='respond'",
        "UPDATE care_events SET recorded=recorded+1 WHERE kind='respond'",
        "DELETE FROM care_events WHERE kind='respond'",
      ]) {
        sqlite.run("SAVEPOINT original");
        try {
          sqlite.run(corruption);
          expect(await read()).toMatchObject([
            {
              state: "resolved",
              reply: null,
              repliedBy: null,
              repliedAt: null,
            },
          ]);
          await expect(verify()).rejects.toThrow(/escalation/i);
        } finally {
          sqlite.run("ROLLBACK TO original; RELEASE original");
        }
      }
      const resolved = changeFor(reply, closed.id, kai.id);
      expect(await hintFor(db, primary, resolved)).toBe("skip");
      expect(await hintFor(db, receiver, resolved)).toBe("refresh");
      expect(
        await hintFor(
          db,
          { actor: mei, caseId: "mei", scope: "patient", grant: null },
          resolved,
        ),
      ).toBe("refresh");
      await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: backup });
      await reviewCredential(db, reviewer, kai.id, false);
      expect(await read()).toEqual(reviewed);
      expect(await verify()).toMatchObject({ captured: 5 });
    }
  },
);
