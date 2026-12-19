import { expect, it } from "vitest";
import {
  putCaseObject,
  reconcileErasure,
  requestErasure,
} from "~/lib/v2/erasure.server";
import { submitted } from "./mocks/v2-records";

async function clearing() {
  const context = await submitted();
  const { db, mei, sqlite, storage } = context;
  await requestErasure(db, mei, "mei");
  const retry = (bucket = storage) => reconcileErasure(db, bucket, "mei");
  expect(await retry()).toBe("held");
  // Simulate the retention decision only in this throwaway database.
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  return { ...context, retry };
}

it("checks a terminal erasure against restored storage and the exact removal receipts", async () => {
  const { db, sqlite, storage, retry } = await clearing();
  expect(await retry()).toBe("pending");
  expect(await retry()).toBe("verified");
  const key = "cases/mei/tmp/recovered";
  await storage.put(key, new Uint8Array([1]));
  expect(await retry()).toBe("mismatch");
  expect(await storage.head(key)).toBeTruthy();
  await storage.delete(key);
  expect(await retry()).toBe("verified");
  for (const damage of [
    "DROP TRIGGER retain_erasure_entry; DELETE FROM erasure_manifest",
    "DROP TRIGGER guard_erasure_entry; DROP TRIGGER revise_erasure_entry; UPDATE erasure_manifest SET removed=removed+1",
    "DROP TRIGGER protect_erasure_state; UPDATE case_erasure SET manifest_digest=NULL",
    "UPDATE user SET emailVerified=1 WHERE id='mei'",
    "INSERT INTO room_intents VALUES('mei','stale',0)",
  ]) {
    sqlite.run("SAVEPOINT clean; " + damage);
    expect(await retry()).toBe("mismatch");
    sqlite.run("ROLLBACK TO clean; RELEASE clean");
  }
  expect(await retry()).toBe("verified");
  await expect(
    putCaseObject(db, storage, "mei", key, new Uint8Array([2])),
  ).rejects.toMatchObject({ status: 404 });
});

it("rejects early verification, cross-case keys and changes to completed receipts", async () => {
  const { sqlite, retry } = await clearing();
  expect(() =>
    sqlite.run(
      "INSERT INTO erasure_manifest(case_id,object_key) VALUES('mei','cases/kai/other')",
    ),
  ).toThrow();
  expect(await retry()).toBe("pending");
  expect(() =>
    sqlite.run("UPDATE case_erasure SET state='verified',verified=unixepoch()"),
  ).toThrow();
  expect(await retry()).toBe("verified");
  for (const sql of [
    "UPDATE case_erasure SET state='cleared'",
    "DELETE FROM case_erasure",
    "UPDATE erasure_manifest SET removed=NULL",
    "DELETE FROM erasure_manifest",
    "INSERT INTO erasure_manifest(case_id,object_key) VALUES('mei','cases/mei/late')",
  ])
    expect(() => sqlite.run(sql)).toThrow();
  expect(await retry()).toBe("verified");
});

it("resumes after a lost delete reply and checks more than one manifest page without touching other prefixes", async () => {
  const { db, storage, retry } = await clearing();
  const sibling = "cases/mei2/untouched";
  await storage.put(sibling, new Uint8Array([1]));
  for (let i = 0; i < 103; i++)
    await storage.put("cases/mei/cache/" + i, new Uint8Array([1]));
  const interrupted = {
    ...storage,
    delete: async (key: string) => {
      await storage.delete(key);
      throw new Error("lost delete reply");
    },
  } as unknown as R2Bucket;
  await expect(retry(interrupted)).rejects.toThrow("lost delete reply");
  for (let i = 0; i < 10; i++) if ((await retry()) === "verified") break;
  expect(await retry()).toBe("verified");
  expect(await storage.head(sibling)).toBeTruthy();
  expect(
    await db
      .prepare("SELECT verified_objects,manifest_digest FROM case_erasure")
      .first(),
  ).toEqual({
    verified_objects: 105,
    manifest_digest: expect.stringMatching(/^[a-f0-9]{64}$/),
  });
  expect(
    await db
      .prepare(
        "SELECT count(*) n FROM erasure_manifest WHERE removed IS NOT NULL",
      )
      .first("n"),
  ).toBe(105);
});

it("does not certify an older manifest after concurrent discovery or a late listing", async () => {
  const { db, sqlite, storage, retry } = await clearing();
  expect(await retry()).toBe("pending");
  const late = "cases/mei/tmp/delayed";
  const raced = {
    ...storage,
    list: async () => {
      sqlite.run(
        "INSERT INTO erasure_manifest(case_id,object_key) VALUES('mei',?)",
        [late],
      );
      sqlite.run(
        "UPDATE erasure_manifest SET removed=unixepoch() WHERE object_key=?",
        [late],
      );
      return { objects: [], truncated: false };
    },
  } as unknown as R2Bucket;
  expect(await retry(raced)).toBe("pending");
  const stale = {
    ...storage,
    list: async () => {
      expect(await retry()).toBe("verified");
      return { objects: [{ key: late }], truncated: false };
    },
  } as unknown as R2Bucket;
  expect(await retry(stale)).toBe("pending");
  expect(await retry()).toBe("verified");
  expect(
    await db
      .prepare("SELECT verified_objects FROM case_erasure")
      .first("verified_objects"),
  ).toBe(3);
  expect(() =>
    sqlite.run(
      "INSERT INTO session(id,userId,token,expiresAt,createdAt,updatedAt) VALUES('new','mei','new',unixepoch()+3600,0,0)",
    ),
  ).toThrow(/retired_identity/);
});

it("keeps a pre-upgrade hold and refuses to reconstruct a missing historical receipt", async () => {
  const { default: initSqlJs } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  const files = await loadMigrations("drizzle/v2");
  expect(files[47]?.name).toBe("0047_erasure_receipts.sql");
  const replay = (start: number, end: number) =>
    replayMigrationFiles((sql) => sqlite.exec(sql), files.slice(start, end));
  await replay(0, 47);
  const { db, storage, mei, kai } = await submitted(sqlite);
  await requestErasure(db, kai, "kai");
  sqlite.run(
    "UPDATE case_erasure SET state='cleared' WHERE case_id='kai'; UPDATE case_erasure SET state='verified',verified=unixepoch() WHERE case_id='kai'",
  );
  await requestErasure(db, mei, "mei");
  await replay(47, 48);
  expect(await reconcileErasure(db, storage, "kai")).toBe("mismatch");
  expect(await reconcileErasure(db, storage, "mei")).toBe("held");
  expect((await storage.list({ prefix: "cases/mei/" })).objects).toHaveLength(
    2,
  );
  sqlite.run("UPDATE case_erasure SET state='cleared' WHERE case_id='mei'");
  expect(await reconcileErasure(db, storage, "mei")).toBe("pending");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(
    await db
      .prepare("SELECT manifest_digest FROM case_erasure WHERE case_id='kai'")
      .first("manifest_digest"),
  ).toBeNull();
});

import {
  createAssistantThread,
  sendAssistantMessage,
} from "~/lib/v2/assistant.server";
import {
  createManualLab,
  deleteManualLab,
  readCaseLabs,
} from "~/lib/v2/labs.server";
import { extractRecord } from "~/lib/v2/record-extract.server";
import { createManualTimelineEvent } from "~/lib/v2/timeline.server";
import { searchClinicalTrials } from "~/lib/v2/trials-search.server";
import { google, insightCase } from "./mocks/insight-case";

it("protects all five private histories under hold and detects restored residue after erasure", async () => {
  const { ctx, db, mei, kai, document, selection, snapshot, sqlite, storage } =
    await insightCase();
  const lab = {
    key: "lab",
    date: "2026-01-01",
    name: "A",
    kind: "numeric",
    token: "1",
    unit: "mg",
  };
  const { id } = await createManualLab(ctx, lab);
  await deleteManualLab(ctx, id);
  await createManualLab({ db, caseId: "kai", actor: kai }, lab);
  await createManualTimelineEvent(ctx, {
    key: "day",
    date: lab.date,
    title: "sample",
    type: "milestone",
  });
  await extractRecord(
    ctx,
    document,
    {
      snapshot,
      key: "extract",
      decision: snapshot,
      revision: 2,
      language: "en",
      prior: null,
      consent: true,
    },
    google({
      labs: [{ quote: "HER2: Positive (3+)", offset: 0 }],
      events: [
        { quote: "2026-01-03 Biopsy pending", offset: 20, type: "pathology" },
      ],
    }),
  );
  await searchClinicalTrials(
    ctx,
    {
      key: "search",
      snapshot,
      condition: "breast",
      markers: [],
      location: "",
      recruiting: true,
      consent: true,
    },
    async () => Response.json({ studies: [] }),
  );
  const thread = await createAssistantThread(ctx, selection);
  await sendAssistantMessage(ctx, thread.id, {
    key: "urgent",
    revision: 0,
    message: "I cannot breathe",
    language: "en",
    consent: false,
  });
  const tables = [
    "clinical_lab_readings",
    "clinical_timeline_events",
    "clinical_trial_searches",
    "record_assistant_threads",
    "record_assistant_messages",
  ];
  const count = (table: string) =>
    db
      .prepare(`SELECT count(*) n FROM ${table} WHERE case_id='mei'`)
      .first("n");
  await requestErasure(db, mei, "mei");
  for (const table of tables) expect(await count(table)).toBeGreaterThan(0);
  await expect(createManualLab(ctx, lab)).rejects.toMatchObject({
    status: 404,
  });
  await expect(readCaseLabs(ctx)).rejects.toMatchObject({ status: 404 });
  sqlite.run("UPDATE case_erasure SET state='cleared' WHERE case_id='mei'");
  const retry = () => reconcileErasure(db, storage, "mei");
  expect(await retry()).toBe("pending");
  expect(await retry()).toBe("verified");
  for (const table of tables) expect(await count(table)).toBe(0);
  expect(await readCaseLabs({ db, caseId: "kai", actor: kai })).toHaveLength(1);
  sqlite.run(
    "INSERT INTO clinical_lab_readings(id,case_id,origin,request_key,digest,name,normalized,date,kind,token,value,unit) SELECT 'restored','mei',origin,request_key,digest,name,normalized,date,kind,token,value,unit FROM clinical_lab_readings WHERE case_id='kai'",
  );
  expect(await retry()).toBe("mismatch");
});

it("clears a registry search saved before any patient snapshot", async () => {
  const { db, mei, sqlite, storage } = await submitted();
  await searchClinicalTrials(
    { db, actor: mei, caseId: "mei" },
    {
      key: "lookup",
      snapshot: null,
      condition: "lung",
      markers: [],
      location: "",
      recruiting: false,
      consent: true,
    },
    async () => Response.json({ studies: [] }),
  );
  await requestErasure(db, mei, "mei");
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  await reconcileErasure(db, storage, "mei");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(sqlite.exec("SELECT * FROM clinical_trial_searches")).toEqual([]);
});
