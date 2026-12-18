// @vitest-environment node
import { expect, it } from "vitest";
import {
  type Actor,
  mutate,
  readCase,
  resolveCaseAccess,
} from "~/lib/v2/care.server";
import {
  type Change,
  changeFor,
  hintFor,
  relayTaskRefreshes,
} from "~/lib/v2/live.server";
import {
  applyCredential,
  repairCoverage,
  reviewCredential,
} from "~/lib/v2/team.server";
import { assignedWork } from "~/lib/v2/work.server";
import { fixture } from "./mocks/care-space";

async function setup(
  scope: "coordinate" | "navigator" | "physician" = "coordinate",
  database?: import("sql.js").Database,
) {
  const f = await fixture(database);
  const { db, mei, lin, kai, nora, reviewer } = f;
  const write = (
    actor: Actor,
    key: string,
    input: Parameters<typeof mutate>[4],
  ) => mutate(db, actor, "mei", key, input);
  async function invite(actor: Actor, role: typeof scope, key = actor.id) {
    const { id } = await write(mei, key, {
      kind: "invite",
      scope: role,
      recipient: actor.id + "@example.test",
    });
    return (await write(actor, key, { kind: "accept", invitation: id })).id;
  }
  if (scope !== "coordinate") {
    await applyCredential(db, lin, scope);
    await reviewCredential(db, reviewer, lin.id, true, scope);
  }
  const first = await invite(lin, scope);
  const second = await invite(kai, "coordinate");
  await invite(nora, "coordinate");
  const share = (key: string, recipients = [first, second]) =>
    write(mei, key, { kind: "task", text: "Ride", recipients });
  const read = async (actor = mei) => (await readCase(db, actor, "mei")).tasks;
  async function connection(actor: Actor) {
    const access = await resolveCaseAccess(db, actor, "mei");
    if (!access) throw new Error("fixture grant");
    return { actor, caseId: "mei", ...access };
  }
  return { ...f, write, first, second, share, read, connection, invite };
}

it("returns unfinished work on loss of helper verification without revealing it to other members", async () => {
  const {
    db,
    sqlite,
    lin,
    kai,
    nora,
    mei,
    first,
    second,
    read,
    share,
    write,
    connection,
  } = await setup();
  const owner = await connection(lin);
  const { id: task } = await share("one");
  await write(lin, "take", { kind: "claim", task, revision: 1 });
  const { id: done } = await share("two");
  await write(lin, "take-two", { kind: "claim", task: done, revision: 1 });
  await write(lin, "done", { kind: "finishTask", task: done, revision: 2 });
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='lin'");
  expect(await read()).toMatchObject([
    { completedBy: "lin", revision: 3 },
    { assignee: null, revision: 3, audience: "kai", canAccept: 1 },
  ]);
  await expect(share("invalid")).rejects.toMatchObject({ status: 409 });
  expect(
    (await readCase(db, mei, "mei")).members.find((m) => m.id === first)
      ?.taskReader,
  ).toBe(0);
  expect(await assignedWork(db, kai)).toMatchObject([
    { target: task, action: "claim" },
  ]);
  const deliveries: Change[] = [];
  expect(
    await relayTaskRefreshes(db, async () => {
      throw new Error("lost");
    }),
  ).toBeGreaterThan(0);
  sqlite.run("UPDATE task_refreshes SET due=0");
  await relayTaskRefreshes(db, async (c, change) => {
    expect(c).toBe("mei");
    deliveries.push(change);
    expect(await hintFor(db, owner, change)).toBe("close");
    for (const actor of [mei, kai])
      expect(await hintFor(db, await connection(actor), change)).toBe(
        "refresh",
      );
    expect(await hintFor(db, await connection(nora), change)).toBe("skip");
  });
  expect(deliveries).toContainEqual({ kind: "task", task });
  expect(
    await db.prepare("SELECT count(*) n FROM task_refreshes").first("n"),
  ).toBe(0);
  sqlite.run("UPDATE user SET emailVerified=1 WHERE id='lin'");
  await expect(
    write(lin, "stale", { kind: "finishTask", task, revision: 2 }),
  ).rejects.toMatchObject({ status: 409 });
  await write(kai, "help", { kind: "claim", task, revision: 3 });
  expect((await read())[1]?.assignee).toBe("kai");
  expect(await assignedWork(db, lin)).toEqual([]);
  expect(second).not.toBe(first);
});

it("shows the release and accepts another helper before scheduled navigator expiry repair", async () => {
  const { db, sqlite, lin, kai, share, read, write } = await setup("navigator");
  const { id: task } = await share("ride");
  await write(lin, "take", { kind: "claim", task, revision: 1 });
  sqlite.run("UPDATE credential_reviews SET expires=0 WHERE subject='lin'");
  expect(await read()).toMatchObject([
    { assignee: null, audience: "kai", canAccept: 1 },
  ]);
  expect(await assignedWork(db, kai)).toMatchObject([
    { target: task, action: "claim" },
  ]);
  await write(kai, "take", { kind: "claim", task, revision: 2 });
  await repairCoverage(db);
  expect(await read()).toMatchObject([{ assignee: "kai", revision: 3 }]);
  expect(await audit(db)).toMatchObject({ released: 1, claims: 2 });
  expect(
    sqlite.exec("SELECT reason,replacement IS NOT NULL FROM task_releases")[0]
      ?.values,
  ).toEqual([["expired", 1]]);
  sqlite.run("DROP TRIGGER retain_task_release; DELETE FROM task_releases");
  await expect(audit(db)).rejects.toThrow(/task/);
});

it("checks co-readers on removal and fences a later hint during relay", async () => {
  const {
    db,
    lin,
    kai,
    nora,
    mei,
    write,
    share,
    first,
    second,
    read,
    connection,
    invite,
  } = await setup();
  const { id: task } = await share("one");
  await write(lin, "take", { kind: "claim", task, revision: 1 });
  const command = { kind: "revoke", grant: first } as const;
  const removed = await write(mei, "remove", command);
  const change = changeFor(command, removed.id, mei.id);
  expect(await hintFor(db, await connection(kai), change)).toBe("refresh");
  expect(await hintFor(db, await connection(nora), change)).toBe("skip");
  await invite(lin, "coordinate", "join");
  expect(await read(lin)).toEqual([]);
  let calls = 0;
  await relayTaskRefreshes(db, async (_, change) => {
    expect(await hintFor(db, await connection(lin), change)).toBe("skip");
    calls++;
    await write(kai, "claim", { kind: "claim", task, revision: 3 });
    await write(mei, "less", { kind: "downgrade", grant: second });
  });
  await relayTaskRefreshes(db, async () => {
    calls++;
  });
  expect(calls).toBe(2);
  expect(await read()).toMatchObject([
    { assignee: null, canAccept: 0, revision: 5 },
  ]);
});
it("rejects an entire task when a hidden physician recipient bypasses the picker", async () => {
  const { share, read } = await setup("physician");
  await expect(share("attempt")).rejects.toMatchObject({ status: 409 });
  expect(await read()).toEqual([]);
});

it("keeps private activity out of task co-reader hints after downgrade", async () => {
  const { db, mei, kai, first, write, share, connection } = await setup();
  await share("one");
  const lower = { kind: "downgrade", grant: first } as const;
  const { id } = await write(mei, "lower", lower);
  const reader = await connection(kai);
  expect(await hintFor(db, reader, changeFor(lower, id, mei.id))).toBe(
    "refresh",
  );
  expect(
    await hintFor(
      db,
      reader,
      changeFor(
        {
          kind: "shareMemory",
          grant: first,
          entry: "unrelated",
          confirmed: true,
        },
        "other",
        mei.id,
      ),
    ),
  ).toBe("skip");
});

it("releases accepted work and removes pending refreshes with an erased task", async () => {
  const { db, mei, lin, sqlite, share, write, first } = await setup();
  const { id: task } = await share("ride");
  await write(lin, "take", { kind: "claim", task, revision: 1 });
  await write(mei, "remove", { kind: "revoke", grant: first });
  const count = () =>
    db.prepare("SELECT count(*) n FROM task_refreshes").first("n");
  expect(await count()).toBe(1);
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  await requestErasure(db, mei, "mei");
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  const bucket = {
    list: async () => ({ objects: [], truncated: false }),
  } as unknown as R2Bucket;
  expect(await reconcileErasure(db, bucket, "mei")).toBe("verified");
  expect(await count()).toBe(0);
  expect(
    sqlite.exec(
      "SELECT (SELECT count(*) FROM task_origins)+(SELECT count(*) FROM task_releases)",
    )[0]?.values,
  ).toEqual([[0]]);
  expect(await audit(db)).toMatchObject({ tasks: 0 });
});

it("refuses a restored assignee, missing release or altered completion inconsistent with the receipts", async () => {
  const { db, sqlite, lin, kai, share, write, second } = await setup();
  const { verifyTaskHistory } = await import(
    "../scripts/v2/verify-task-history.mjs"
  );
  const verify = () =>
    verifyTaskHistory(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  const { id: task } = await share("job");
  await write(lin, "first", { kind: "claim", task, revision: 1 });
  await verify();
  expect(() =>
    sqlite.run("UPDATE care_tasks SET assignee=? WHERE id=?", [second, task]),
  ).toThrow(/stale_task/);
  sqlite.run("SAVEPOINT clean; DROP TRIGGER record_task_release");
  sqlite.run("UPDATE care_tasks SET assignee=? WHERE id=?", [second, task]);
  await expect(verify()).rejects.toThrow(/task/);
  sqlite.run("ROLLBACK TO clean");
  await write(lin, "back", { kind: "returnTask", task, revision: 2 });
  await write(kai, "second", { kind: "claim", task, revision: 3 });
  const done = await write(kai, "done", {
    kind: "finishTask",
    task,
    revision: 4,
  });
  expect(await verify()).toEqual({
    tasks: 1,
    claims: 2,
    finished: 1,
    returned: 1,
    released: 0,
    legacyReleases: 0,
  });
  sqlite.run("SAVEPOINT history; DELETE FROM task_outcomes WHERE finished=0");
  await expect(verify()).rejects.toThrow(/task/);
  sqlite.run("ROLLBACK TO history");
  sqlite.run("UPDATE care_events SET digest='altered' WHERE id=?", [done.id]);
  await expect(verify()).rejects.toThrow(/task/);
});

async function audit(db: D1Database) {
  const { verifyTaskHistory } = await import(
    "../scripts/v2/verify-task-history.mjs"
  );
  return verifyTaskHistory(
    async (sql: string) => (await db.prepare(sql).all()).results,
  );
}

it("checks task text and the full original selection before trusting a restored ride", async () => {
  const { db, sqlite, first, second, share } = await setup();
  await share("ride", [second, first]);
  await audit(db);
  expect(() => sqlite.run("UPDATE care_tasks SET body='different'")).toThrow(
    /immutable/,
  );
  sqlite.run(
    "SAVEPOINT original; DROP TRIGGER keep_task_body; UPDATE care_tasks SET body='different'",
  );
  await expect(audit(db)).rejects.toThrow(/task/);
  sqlite.run(
    "ROLLBACK TO original; UPDATE care_events SET digest='altered' WHERE kind='task'",
  );
  await expect(audit(db)).rejects.toThrow(/task/);
  sqlite.run("ROLLBACK TO original");
  sqlite.run("DROP TRIGGER retain_task_audience");
  sqlite.run("DELETE FROM task_audience WHERE grant_id=?", [second]);
  await expect(audit(db)).rejects.toThrow(/task/);
  sqlite.run("ROLLBACK TO original");
  const add =
    "INSERT INTO task_audience(case_id,task,grant_id) SELECT t.case_id,t.id,g.id FROM care_tasks t JOIN care_grants g ON g.member='nora'";
  expect(() => sqlite.run(add)).toThrow(/immutable/);
  expect(() => sqlite.run("DELETE FROM task_audience")).toThrow(/immutable/);
  expect(() => sqlite.run("UPDATE task_audience SET grant_id='other'")).toThrow(
    /immutable/,
  );
});

it("rejects an unrecorded release even if the resulting owner is plausible", async () => {
  const { db, sqlite, lin, share, write } = await setup();
  const { id: task } = await share("ride");
  await write(lin, "first", { kind: "claim", task, revision: 1 });
  await write(lin, "back", { kind: "returnTask", task, revision: 2 });
  sqlite.run(
    "DELETE FROM task_outcomes; DELETE FROM care_events WHERE kind='returnTask'",
  );
  await expect(audit(db)).rejects.toThrow(/task/);
});

it("distinguishes loss of verification, downgrade and revocation across repeated claims", async () => {
  const { db, sqlite, lin, kai, mei, share, first, second, write } =
    await setup();
  const { id: task } = await share("ride");
  await write(lin, "first", { kind: "claim", task, revision: 1 });
  sqlite.run(
    "UPDATE user SET emailVerified=0 WHERE id='lin'; UPDATE user SET emailVerified=1 WHERE id='lin'",
  );
  await write(kai, "next", { kind: "claim", task, revision: 3 });
  await write(mei, "less", { kind: "downgrade", grant: second });
  await write(lin, "third", { kind: "claim", task, revision: 5 });
  await write(mei, "remove", { kind: "revoke", grant: first });
  expect(
    sqlite.exec(
      "SELECT revision,grant_id,reason FROM task_releases ORDER BY revision",
    )[0]?.values,
  ).toEqual([
    [2, first, "identity"],
    [4, second, "downgraded"],
    [6, first, "revoked"],
  ]);
  expect(await audit(db)).toMatchObject({ released: 3, legacyReleases: 0 });
  expect(() =>
    sqlite.run("UPDATE task_releases SET reason='identity'"),
  ).toThrow(/immutable/);
  expect(() => sqlite.run("DELETE FROM task_releases")).toThrow(/immutable/);
  sqlite.run("DROP TRIGGER keep_task_release");
  sqlite.run("UPDATE task_releases SET grant_id=? WHERE revision=6", [second]);
  await expect(audit(db)).rejects.toThrow(/task/);
});

it("rolls back the entire removal if its release cannot be recorded", async () => {
  const { sqlite, lin, mei, share, first, write, read } = await setup();
  const { id: task } = await share("ride");
  await write(lin, "first", { kind: "claim", task, revision: 1 });
  sqlite.run(
    "CREATE TRIGGER fail_release BEFORE INSERT ON task_releases BEGIN SELECT RAISE(ABORT,'storage'); END",
  );
  await expect(
    write(mei, "remove", { kind: "revoke", grant: first }),
  ).rejects.toThrow();
  expect(await read(lin)).toMatchObject([{ assignee: "lin", revision: 2 }]);
  expect(
    sqlite.exec("SELECT count(*) FROM care_events WHERE kind='revoke'")[0]
      ?.values,
  ).toEqual([[0]]);
});

it.each(["renewed", "withdrawn", "expired"] as const)(
  "binds navigator release to the exact review for %s standing",
  async (reason) => {
    const { db, sqlite, lin, reviewer, first, share, write } =
      await setup("navigator");
    const { id: task } = await share("ride");
    await write(lin, "take", { kind: "claim", task, revision: 1 });
    let review: string;
    if (reason === "expired") {
      const row = await db
        .prepare("SELECT id,expires FROM credential_reviews")
        .first<{ id: string; expires: number }>();
      if (!row) throw new Error("fixture review");
      review = row.id;
      sqlite.create_function("unixepoch", () => row.expires);
      await repairCoverage(db);
    } else {
      if (reason === "renewed") await applyCredential(db, lin, "navigator");
      review = (
        await reviewCredential(
          db,
          reviewer,
          lin.id,
          reason === "renewed",
          "navigator",
        )
      ).id;
    }
    expect(
      sqlite.exec(
        "SELECT reason,grant_id,review,replacement FROM task_releases",
      )[0]?.values,
    ).toEqual([[reason, first, review, null]]);
    expect(await audit(db)).toMatchObject({ released: 1, claims: 1 });
    sqlite.run("UPDATE credential_reviews SET subject='kai'");
    await expect(audit(db)).rejects.toThrow(/task/);
  },
);

it("limits unaudited releases to revisions predating the upgrade", async () => {
  const { default: init } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const SQL = await init();
  const sqlite = new SQL.Database();
  const files = await loadMigrations("drizzle/v2");
  const replay = (subset: typeof files) =>
    replayMigrationFiles((sql) => sqlite.exec(sql), subset);
  await replay(files.slice(0, 54));
  const { db, lin, kai, first, second, share, write } = await setup(
    "coordinate",
    sqlite,
  );
  const { id: task } = await share("ride", [second, first]);
  await write(lin, "first", { kind: "claim", task, revision: 1 });
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='lin'");
  await replay(files.slice(54));
  await write(kai, "second", { kind: "claim", task, revision: 3 });
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='kai'");
  expect(await audit(db)).toMatchObject({
    released: 1,
    legacyReleases: 1,
    claims: 2,
  });
  sqlite.run("DROP TRIGGER retain_task_release; DELETE FROM task_releases");
  await expect(audit(db)).rejects.toThrow(/task/);
});
