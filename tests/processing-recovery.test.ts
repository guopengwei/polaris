// @vitest-environment node

import { translateGuide } from "@workers/workflows/translation";
import { expect, it, vi } from "vitest";
import {
  creditFixture,
  insights,
  publishPdf,
  runGuide,
} from "~/lib/v2/analysis.server";
import { mutate } from "~/lib/v2/care.server";
import {
  acceptUpload,
  completeIngestion,
  downloadOriginal,
} from "~/lib/v2/records.server";
import { repairStarts } from "~/lib/v2/repair.server";
import { submitted } from "./mocks/v2-records";

async function pending(database?: import("sql.js").Database) {
  const f = await submitted(database);
  const { db, mei, storage, sqlite } = f;
  const epoch = Math.floor(Date.now() / 1000);
  const advance = (seconds: number) =>
    sqlite.create_function("unixepoch", () => epoch + seconds);
  advance(0);
  const { id: document } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "next",
    f.file,
  );
  const { id: snapshot } = await mutate(db, mei, "mei", "source", {
    kind: "review",
    document: f.id,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  });
  await creditFixture(db, mei, "evt", "test-payment");
  const { id: run } = await mutate(db, mei, "mei", "guide", {
    kind: "guide",
    snapshot,
    price: 1,
    version: "simulation-v1",
    language: "en",
  });
  advance(20);
  await runGuide(db, run, storage);
  const artifact = (await insights(db, mei, "mei")).runs[0]?.artifact ?? "";
  advance(40);
  const { id: translation } = await mutate(db, mei, "mei", "translation", {
    kind: "translateGuide",
    artifact,
    language: "zh",
  });
  const starts: string[] = [];
  const workflow = {
    createBatch: async (items: { id: string }[]) =>
      starts.push(...items.map((r) => r.id)),
  };
  const env = {
    DB: db,
    ENVIRONMENT: "development",
    CARE_SPACE_MODE: "fixture",
    DOCUMENT_WORKFLOW: workflow,
    ANALYSIS_WORKFLOW: workflow,
    RENDER_WORKFLOW: workflow,
    CARE_CASE_ROOM: {
      getByName: () => ({ fetch: async () => new Response() }),
    },
  };
  const tick = async () => {
    const { default: ops } = await import("@workers/ops");
    await ops.scheduled(
      {} as ScheduledController,
      env as unknown as Parameters<typeof ops.scheduled>[1],
    );
  };
  return {
    ...f,
    advance,
    epoch,
    document,
    artifact,
    translation,
    starts,
    tick,
  };
}

it("expires each stage at its own admission time, preserving the guide, original and charge", async () => {
  const {
    db,
    storage,
    mei,
    advance,
    document,
    artifact,
    translation,
    starts,
    tick,
  } = await pending();
  advance(899);
  await tick();
  expect(starts.sort()).toEqual(
    [document, artifact, "translation-" + translation].sort(),
  );
  starts.length = 0;
  advance(900);
  await tick();
  expect(starts.sort()).toEqual(
    [artifact, "translation-" + translation].sort(),
  );
  await completeIngestion(db, storage, document);
  expect(
    await db
      .prepare(
        "SELECT status,revision,extracted FROM care_documents WHERE id=?",
      )
      .bind(document)
      .first(),
  ).toEqual({ status: "failed", revision: 1, extracted: null });
  expect((await downloadOriginal(db, storage, mei, "mei", document)).ok).toBe(
    true,
  );
  starts.length = 0;
  advance(920);
  await tick();
  expect(starts).toEqual(["translation-" + translation]);
  advance(940);
  starts.length = 0;
  await Promise.all([tick(), tick()]);
  expect(starts).toEqual([]);
  await publishPdf(db, artifact, { key: "late", digest: "late" });
  await translateGuide(db, translation);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 0,
    runs: [
      {
        state: "published",
        pdf: "failed",
        citations: [{ quote: "Test A: 7 units." }],
        translations: [{ state: "failed" }],
      },
    ],
  });
  expect(
    await db.prepare("SELECT count(*) n FROM credit_ledger").first("n"),
  ).toBe(3);
});

it("fences extraction at the R2 write and both derivatives before scheduled repair runs", async () => {
  const { db, sqlite, storage, advance, document, artifact, translation } =
    await pending();
  advance(899);
  const put = storage.put.bind(storage);
  storage.put = (async (...args: Parameters<typeof put>) => {
    const reply = await put(...args);
    advance(900);
    return reply;
  }) as typeof storage.put;
  await completeIngestion(db, storage, document);
  expect(
    await db
      .prepare("SELECT extracted FROM care_documents WHERE id=?")
      .bind(document)
      .first("extracted"),
  ).toBeNull();
  advance(940);
  await publishPdf(db, artifact, { key: "late", digest: "late" });
  await translateGuide(db, translation);
  expect(
    await db
      .prepare("SELECT object_key FROM artifact_pdfs")
      .first("object_key"),
  ).toBeNull();
  expect(
    await db.prepare("SELECT lines FROM guide_translations").first("lines"),
  ).toBeNull();
  expect(() =>
    sqlite.run("UPDATE care_events SET recorded=recorded+900 WHERE id=?", [
      document,
    ]),
  ).toThrow();
  expect(() =>
    sqlite.run("UPDATE artifact_pdfs SET state='ready',object_key='late'"),
  ).toThrow();
  expect(() =>
    sqlite.run(
      "UPDATE care_documents SET status='original',revision=1 WHERE id=?",
      [document],
    ),
  ).toThrow();
});

it("rotates bounded start retries after a lost batch response without allocating new job IDs", async () => {
  const { db, mei, storage, file } = await submitted();
  const expected: string[] = [];
  for (let i = 0; i < 24; i++)
    expected.push(
      (await acceptUpload(db, storage, mei, "mei", "upload" + i, file)).id,
    );
  const seen: string[] = [];
  const workflow = {
    createBatch: async (items: { id: string; params: { id: string } }[]) => {
      expect(items.length).toBeLessThanOrEqual(10);
      for (const item of items) {
        expect(item.params.id).toBe(item.id);
        seen.push(item.id);
      }
      if (seen.length === 10) throw new Error("lost response");
    },
  } as unknown as Workflow<{ id: string }>;
  const env = {
    DB: db,
    ANALYSIS_WORKFLOW: workflow,
    DOCUMENT_WORKFLOW: workflow,
    RENDER_WORKFLOW: workflow,
  };
  await expect(repairStarts(env)).rejects.toThrow();
  await Promise.all([repairStarts(env), repairStarts(env)]);
  expect(new Set(seen)).toEqual(new Set(expected));
  expect(seen.length).toBe(30);
});

it("preserves old clocks on upgrade and recovers other families when one timeout rolls back", async () => {
  const { default: init } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const dbFiles = await loadMigrations("drizzle/v2");
  const index = dbFiles.findIndex(
    (file) => file.name === "0051_processing_recovery.sql",
  );
  expect(index).toBe(51);
  const SQL = await init();
  const sqlite = new SQL.Database();
  await replayMigrationFiles(
    (sql) => sqlite.exec(sql),
    dbFiles.slice(0, index),
  );
  const { db, document, epoch, advance, tick } = await pending(sqlite);
  advance(941);
  await replayMigrationFiles(
    (sql) => sqlite.exec(sql),
    dbFiles.slice(index, index + 1),
  );
  expect(
    await db
      .prepare("SELECT deadline FROM document_work WHERE id=?")
      .bind(document)
      .first("deadline"),
  ).toBe(epoch + 900);
  expect(
    await db.prepare("SELECT deadline FROM pdf_work").first("deadline"),
  ).toBe(epoch + 920);
  expect(
    await db.prepare("SELECT deadline FROM translation_jobs").first("deadline"),
  ).toBe(epoch + 940);
  // The current scheduled worker also checks tables added after 0051.
  await replayMigrationFiles(
    (sql) => sqlite.exec(sql),
    dbFiles.slice(index + 1),
  );
  sqlite.run(
    "CREATE TRIGGER lost_pdf BEFORE UPDATE ON artifact_pdfs BEGIN SELECT RAISE(ABORT,'fixture'); END",
  );
  await expect(tick()).rejects.toThrow("Scheduled repair incomplete");
  const receipts = async () =>
    db
      .prepare(
        "SELECT d.timed_out doc,p.timed_out pdf,t.timed_out translation FROM care_documents d,artifact_pdfs p,guide_translations t WHERE d.id=?",
      )
      .bind(document)
      .first();
  expect(await receipts()).toEqual({
    doc: epoch + 941,
    pdf: null,
    translation: epoch + 941,
  });
  sqlite.run("DROP TRIGGER lost_pdf");
  advance(965);
  await tick();
  expect(await receipts()).toEqual({
    doc: epoch + 941,
    pdf: epoch + 965,
    translation: epoch + 941,
  });
  expect(() =>
    sqlite.run("UPDATE guide_translations SET timed_out=NULL"),
  ).toThrow();
  expect(() => sqlite.run("UPDATE artifact_pdfs SET timed_out=NULL")).toThrow();
  expect(() =>
    sqlite.run(
      "UPDATE care_documents SET status='pending',revision=0 WHERE status='failed'",
    ),
  ).toThrow();
});

it("avoids dispatch and new timeout writes on an archived case without renewing its deadline on reversal", async () => {
  const { db, mei, advance, starts, tick, document } = await pending();
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  await tick();
  advance(950);
  await tick();
  const read = () =>
    db
      .prepare("SELECT status FROM care_documents WHERE id=?")
      .bind(document)
      .first("status");
  expect(await read()).toBe("pending");
  expect(
    await db.prepare("SELECT state FROM guide_translations").first("state"),
  ).toBe("superseded");
  await mutate(db, mei, "mei", "restore", {
    kind: "restore",
    confirmed: true,
    revision: 1,
  });
  await tick();
  expect(starts).toEqual([]);
  expect(await read()).toBe("failed");
  expect(
    await db.prepare("SELECT state FROM artifact_pdfs").first("state"),
  ).toBe("failed");
});

it("limits the offline clock to one admission and drops it even on a failed hold", async () => {
  const { db, sqlite, mei, id, storage, file } = await submitted();
  const { expiredRequest } = await import("../scripts/v2/expired-request.mjs");
  const { id: snapshot } = await mutate(db, mei, "mei", "accept", {
    kind: "review",
    document: id,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  });
  const guide = (key: string) =>
    mutate(db, mei, "mei", key, {
      kind: "guide",
      snapshot,
      price: 1,
      version: "simulation-v1",
      language: "en",
    });
  const triggers = () =>
    sqlite.exec(
      "SELECT name FROM sqlite_schema WHERE type='trigger' ORDER BY name",
    );
  const before = triggers();
  const write = vi.fn(guide);
  try {
    vi.stubEnv("POLARIS_V2_REHEARSAL", undefined);
    await expect(expiredRequest(db, write)).rejects.toThrow();
    vi.stubEnv("POLARIS_V2_REHEARSAL", "../state");
    await expect(expiredRequest(db, write)).rejects.toThrow();
    expect(write).not.toHaveBeenCalled();
    vi.stubEnv("POLARIS_V2_REHEARSAL", "1234567890abcdef");
    await creditFixture(db, mei, "one", "one");
    sqlite.run(
      "CREATE TRIGGER fail_hold BEFORE INSERT ON credit_ledger WHEN NEW.amount<0 BEGIN SELECT RAISE(ABORT,'hold_failed'); END",
    );
    await expect(expiredRequest(db, write)).rejects.toMatchObject({
      status: 503,
    });
    sqlite.run("DROP TRIGGER fail_hold");
    expect(triggers()).toEqual(before);
    expect(
      sqlite.exec("SELECT id FROM care_events WHERE kind='guide'"),
    ).toHaveLength(0);
    expect(sqlite.exec("SELECT id FROM ai_runs")).toHaveLength(0);
    expect((await insights(db, mei, "mei")).available).toBe(1);
    const { id: run } = await expiredRequest(db, async (key: string) => {
      await acceptUpload(db, storage, mei, "mei", "other", file);
      return guide(key);
    });
    expect(triggers()).toEqual(before);
    expect(
      await db
        .prepare(
          "SELECT deadline<unixepoch() expired FROM pending_guides WHERE id=?",
        )
        .bind(run)
        .first("expired"),
    ).toBe(1);
    expect(
      await db
        .prepare(
          "SELECT count(*) n FROM care_events WHERE recorded<=unixepoch()-900",
        )
        .first("n"),
    ).toBe(1);
    expect((await insights(db, mei, "mei")).available).toBe(0);
  } finally {
    vi.unstubAllEnvs();
  }
});
