// @vitest-environment node
import { expect, it } from "vitest";
import { creditFixture, insights, runGuide } from "~/lib/v2/analysis.server";
import { verifyCaseView } from "~/lib/v2/attestation.server";
import { mutate, readCase } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { submitted } from "./mocks/v2-records";

async function ready(database?: import("sql.js").Database) {
  const f = await submitted(database);
  const { id: snapshot } = await mutate(f.db, f.mei, "mei", "review", {
    kind: "review",
    document: f.id,
    date: "2026-11-14",
    revision: 1,
    quote: "Test A: 7 units.",
  });
  const input = {
    kind: "guide",
    snapshot,
    price: 1,
    version: "simulation-v1",
    language: "en",
  } as const;
  return { ...f, input };
}
it("reserves the last simulated credit once and publishes only cited excerpts once", async () => {
  const { db, storage, mei, input } = await ready();
  await creditFixture(db, mei, "evtA", "test-payment");
  await creditFixture(db, mei, "evtB", "test-payment");
  const results = await Promise.allSettled(
    ["x", "y"].map((k) => mutate(db, mei, "mei", k, input)),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const state = await insights(db, mei, "mei");
  expect(state.available).toBe(0);
  const id = state.runs[0]?.id ?? "";
  await runGuide(db, id, storage);
  await runGuide(db, id, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 0,
    runs: [
      { id, state: "published", citations: [{ quote: "Test A: 7 units." }] },
    ],
  });
});
it("releases a superseded reservation and fences late publication", async () => {
  const { db, storage, mei, input, id } = await ready();
  await creditFixture(db, mei, "evtA", "payment");
  const run = await mutate(db, mei, "mei", "k", input);
  await mutate(db, mei, "mei", "remove", {
    kind: "withdraw",
    document: id,
    revision: 2,
  });
  await runGuide(db, run.id, storage);
  await runGuide(db, run.id, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ state: "superseded", citations: [] }],
  });
});

it("keeps the guide when its PDF fails and rejects a stale PDF after withdrawal", async () => {
  const { db, storage, mei, input, id } = await ready();
  const { publishPdf, downloadPdf } = await import("~/lib/v2/analysis.server");
  await creditFixture(db, mei, "local", "purchase");
  const run = await mutate(db, mei, "mei", "run", input);
  await runGuide(db, run.id, storage);
  const guide = (await insights(db, mei, "mei")).runs[0];
  expect(guide?.citations).toHaveLength(1);
  const artifact = guide?.artifact ?? "";
  await publishPdf(db, artifact, null);
  expect((await insights(db, mei, "mei")).runs[0]?.pdf).toBe("failed");
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document: id,
    revision: 2,
  });
  await publishPdf(db, artifact, { key: "sample", digest: "fake" });
  await expect(
    downloadPdf(db, {} as R2Bucket, mei, "mei", artifact),
  ).rejects.toMatchObject({ status: 404 });
  expect((await insights(db, mei, "mei")).runs[0]?.citations).toHaveLength(0);
});

it("verifies the exact Stripe test body, handles reorder, and compensates once", async () => {
  const { db, mei } = await ready();
  const { checkout, receiveTestEvent, testEnvelope } = await import(
    "~/lib/v2/checkout.server"
  );
  const secret = crypto.randomUUID();
  const id = await checkout(db, mei, "order1");
  const paid = await testEnvelope(secret, id, "paid");
  await expect(
    receiveTestEvent(db, secret, paid.raw + " ", paid.signature),
  ).rejects.toMatchObject({ status: 400 });
  const apply = async (state: "paid" | "unpaid" | "refunded") => {
    const event = await testEnvelope(secret, id, state);
    await receiveTestEvent(db, secret, event.raw, event.signature);
  };
  await receiveTestEvent(db, secret, paid.raw, paid.signature);
  await receiveTestEvent(db, secret, paid.raw, paid.signature);
  await apply("unpaid");
  await apply("paid");
  expect((await insights(db, mei, "mei")).available).toBe(1);
  await apply("refunded");
  await apply("refunded");
  await apply("paid");
  expect((await insights(db, mei, "mei")).available).toBe(0);
  expect(
    await db.prepare("SELECT count(*) AS n FROM credit_ledger").first("n"),
  ).toBe(2);
});

it("repairs missed starts with the same IDs and releases a rejected guide exactly once", async () => {
  const { db, storage, mei, input, sqlite } = await ready();
  await creditFixture(db, mei, "evt", "payment");
  const { id } = await mutate(db, mei, "mei", "admit", input);
  const { repairStarts, health } = await import("~/lib/v2/repair.server");
  const ids: string[] = [];
  const workflow = {
    createBatch: async (items: { id: string }[]) =>
      ids.push(...items.map((x) => x.id)),
  } as unknown as Workflow<{ id: string }>;
  const env = {
    DB: db,
    ANALYSIS_WORKFLOW: workflow,
    DOCUMENT_WORKFLOW: workflow,
    RENDER_WORKFLOW: workflow,
  };
  await repairStarts(env);
  await repairStarts(env);
  expect(ids).toEqual([id, id]);
  sqlite.run("UPDATE care_documents SET extracted=NULL");
  await runGuide(db, id, storage);
  await runGuide(db, id, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ state: "failed", citations: [] }],
  });
  expect(await health(db)).toMatchObject({ reserved: 0, unsettled: 0 });
});

it.each(["retry", "correction", "condition"] as const)(
  "rejects an assembled Manage retry after patient %s",
  async (action) => {
    const f = await ready();
    const { db, mei, lin, input, id } = f;
    const { confirmedManager } = await import("./mocks/care-space");
    const { failGuide, assignedRecoveries } = await import(
      "~/lib/v2/analysis.server"
    );
    const grant = await confirmedManager(f);
    await creditFixture(db, mei, "seed", "payment");
    const { id: run } = await mutate(db, mei, "mei", "paid", input);
    await failGuide(db, run);
    const assign = { kind: "assignRecovery", grant, run } as const;
    const event = await mutate(db, mei, "mei", "assign", assign);
    const offer = changeFor(assign, event.id, mei.id);
    const view = {
      ...(await readCase(db, lin, "mei")),
      assigned: null,
      recoveries: await assignedRecoveries(db, lin, "mei"),
    };
    const socket = { actor: lin, caseId: "mei", ...view.access };
    expect(view.recoveries).toEqual([{ id: run }]);
    await verifyCaseView(db, lin, "mei", view);
    expect(await hintFor(db, socket, offer)).toBe("refresh");
    const condition = {
      kind: "condition",
      confirmed: true,
      revision: 1,
      selection: { provenance: "personal", label: "Personal sample" },
    } as const;
    const commands = {
      retry: { kind: "recover", run },
      condition,
      correction: {
        kind: "review",
        document: id,
        date: "2026-10-12",
        quote: "Test A: 7 units.",
        revision: 2,
      },
    } as const;
    const command = commands[action];
    const result = await mutate(db, mei, "mei", "change", command);
    await expect(verifyCaseView(db, lin, "mei", view)).rejects.toMatchObject({
      status: 404,
    });
    expect(await assignedRecoveries(db, lin, "mei")).toEqual([]);
    expect(await hintFor(db, socket, offer)).toBe("skip");
    const change = changeFor(command, result.id, mei.id);
    expect(await hintFor(db, socket, change)).toBe("refresh");
    const later = {
      ...condition,
      revision: action === "retry" ? 1 : 2,
      selection:
        action === "condition"
          ? ({ provenance: "unknown" } as const)
          : condition.selection,
    };
    const privateChange = await mutate(db, mei, "mei", "private", later);
    expect(
      await hintFor(db, socket, changeFor(later, privateChange.id, mei.id)),
    ).toBe("skip");
    await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
    await confirmedManager(f, "new");
    expect(await hintFor(db, socket, change)).toBe("close");
    const next = {
      actor: lin,
      caseId: "mei",
      ...(await readCase(db, lin, "mei")).access,
    };
    expect(await hintFor(db, next, change)).toBe("skip");
  },
);

it("audits assigned revisions and retries after removal and clearance without retaining the records", async () => {
  const f = await ready();
  const { db, sqlite, mei, lin, id, input, storage } = f;
  const { confirmedManager } = await import("./mocks/care-space");
  const { failGuide } = await import("~/lib/v2/analysis.server");
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const { verifyDelegations } = await import(
    "../scripts/v2/verify-delegations.mjs"
  );
  const audit = () =>
    verifyDelegations(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  const grant = await confirmedManager(f);
  await creditFixture(db, mei, "seed", "payment");
  const { id: run } = await mutate(db, mei, "mei", "paid", input);
  await failGuide(db, run);
  await mutate(db, mei, "mei", "retry", { kind: "assignRecovery", grant, run });
  await mutate(db, lin, "mei", "free", { kind: "recover", run });
  await mutate(db, mei, "mei", "review2", {
    kind: "assignReview",
    grant,
    document: id,
    revision: 2,
  });
  await mutate(db, lin, "mei", "correct", {
    kind: "review",
    document: id,
    date: "2026-10-12",
    quote: "Test A: 7 units.",
    revision: 2,
  });
  await mutate(db, mei, "mei", "revoke", { kind: "revoke", grant });
  expect(await audit()).toEqual({ reviews: 1, retries: 1, erased: 0 });
  for (const sql of [
    "UPDATE care_delegations SET revision=1 WHERE revision=2",
    "UPDATE care_delegations SET target=(SELECT id FROM care_documents LIMIT 1) WHERE revision=0",
    "DELETE FROM care_delegations WHERE revision=0",
    "DELETE FROM helper_events WHERE id IN (SELECT id FROM guide_recoveries)",
    "UPDATE care_events SET actor='kai' WHERE kind='assignReview'",
    "UPDATE care_events SET digest='bad' WHERE kind='assignRecovery'",
    "UPDATE care_events SET digest='bad' WHERE kind='confirm'",
  ]) {
    sqlite.run("SAVEPOINT corrupt");
    try {
      sqlite.run(sql);
      await expect(audit()).rejects.toThrow(/delegation/i);
    } finally {
      sqlite.run("ROLLBACK TO corrupt; RELEASE corrupt");
    }
  }
  await requestErasure(db, mei, "mei");
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  expect(await reconcileErasure(db, storage, "mei")).toBe("pending");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await audit()).toEqual({ reviews: 0, retries: 0, erased: 2 });
});

it("recovers a service interruption once for free under an explicit grant without sharing history or the wallet", async () => {
  const f = await ready();
  const { db, storage, mei, lin, input } = f;
  const { confirmedManager } = await import("./mocks/care-space");
  const { failGuide, assignedRecoveries } = await import(
    "~/lib/v2/analysis.server"
  );
  const grant = await confirmedManager(f);
  const { assignedWork } = await import("~/lib/v2/work.server");
  expect(await assignedWork(db, lin)).toEqual([]);
  await creditFixture(db, mei, "seed", "payment");
  await expect(mutate(db, lin, "mei", "paid", input)).rejects.toMatchObject({
    status: 403,
  });
  const { id: run } = await mutate(db, mei, "mei", "paid", input);
  await failGuide(db, run);
  expect((await insights(db, mei, "mei")).available).toBe(1);
  const retry = { kind: "recover", run } as const;
  await expect(mutate(db, lin, "mei", "blind", retry)).rejects.toMatchObject({
    status: 404,
  });
  await mutate(db, mei, "mei", "assign", {
    kind: "assignRecovery",
    grant,
    run,
  });
  expect(await assignedRecoveries(db, lin, "mei")).toEqual([{ id: run }]);
  expect(await assignedWork(db, lin)).toMatchObject([
    { action: "recover", target: run },
  ]);
  const replacement = await mutate(db, lin, "mei", "free", retry);
  expect(await mutate(db, lin, "mei", "free", retry)).toEqual(replacement);
  expect(await assignedWork(db, lin)).toEqual([]);
  await expect(
    mutate(db, mei, "mei", "duplicate", retry),
  ).rejects.toMatchObject({ status: 409 });
  await runGuide(db, replacement.id, storage);
  await failGuide(db, replacement.id);
  await expect(insights(db, lin, "mei")).rejects.toMatchObject({ status: 403 });
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ state: "published" }, { state: "interrupted" }],
  });
});

it("refreshes only an available guide on a new snapshot with no credit and no duplicate paid admission", async () => {
  const f = await ready();
  const { db, storage, mei, id, input } = f;
  expect((await insights(db, mei, "mei")).runs).toEqual([]);
  await creditFixture(db, mei, "1", "a");
  await creditFixture(db, mei, "2", "b");
  const first = await mutate(db, mei, "mei", "paid", input);
  await expect(mutate(db, mei, "mei", "other", input)).rejects.toMatchObject({
    status: 409,
  });
  await runGuide(db, first.id, storage);
  const correction = {
    kind: "review",
    document: id,
    revision: 2,
    date: "2026-10-12",
    quote: "Test A: 7 units.",
  } as const;
  const changed = await mutate(db, mei, "mei", "correct", correction);
  await mutate(db, mei, "mei", "correct", correction);
  const next = await insights(db, mei, "mei");
  expect(next).toMatchObject({
    available: 1,
    runs: [
      { state: "reserved", refresh: 1, price: 0, language: "en" },
      { state: "published", citations: [] },
    ],
  });
  await expect(
    mutate(db, mei, "mei", "repeated", { ...input, snapshot: changed.id }),
  ).rejects.toMatchObject({ status: 409 });
  await runGuide(db, next.runs[0]!.id, storage);
  const current = await insights(db, mei, "mei");
  expect(current.runs[0]?.citations).toMatchObject([{ date: correction.date }]);
  expect(current.available).toBe(1);
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document: id,
    revision: 3,
  });
  expect((await insights(db, mei, "mei")).runs).toHaveLength(2);
});

it("keeps translations private, independently repairable and free, with the original and the exact review receipt", async () => {
  const { db, storage, mei, lin, input, id: document } = await ready();
  await creditFixture(db, mei, "t", "buy");
  await creditFixture(db, mei, "t2", "buy2");
  const admitted = await mutate(db, mei, "mei", "guide", input);
  await runGuide(db, admitted.id, storage);
  const artifact = (await insights(db, mei, "mei")).runs[0]?.artifact ?? "";
  await expect(
    mutate(db, mei, "mei", "second", { ...input, language: "zh" }),
  ).rejects.toMatchObject({ status: 409 });
  const request = { kind: "translateGuide", artifact, language: "zh" } as const;
  await expect(mutate(db, lin, "mei", "no", request)).rejects.toMatchObject({
    status: 404,
  });
  const job = await mutate(db, mei, "mei", "translation", request);
  expect(await mutate(db, mei, "mei", "translation", request)).toEqual(job);
  await expect(mutate(db, mei, "mei", "again", request)).rejects.toMatchObject({
    status: 409,
  });
  const { repairStarts } = await import("~/lib/v2/repair.server");
  const ids: string[] = [];
  const workflow = {
    createBatch: async (items: { id: string }[]) =>
      ids.push(...items.map((x) => x.id)),
  } as unknown as Workflow<{ id: string }>;
  await repairStarts({
    DB: db,
    ANALYSIS_WORKFLOW: workflow,
    DOCUMENT_WORKFLOW: workflow,
    RENDER_WORKFLOW: workflow,
  });
  expect(ids).toContain("translation-" + job.id);
  const review = {
    kind: "confirmTranslation",
    translation: job.id,
    confirmed: true,
  } as const;
  await expect(
    mutate(db, mei, "mei", "tooearly", review),
  ).rejects.toMatchObject({ status: 409 });
  const { translateGuide } = await import("@workers/workflows/translation");
  await translateGuide(db, job.id);
  await translateGuide(db, job.id);
  const confirm = await mutate(db, mei, "mei", "reviewed", review);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [
      {
        id: admitted.id,
        artifact,
        pdf: "pending",
        citations: [{ quote: "Test A: 7 units." }],
        translations: [
          {
            id: job.id,
            source: "en",
            requested: "zh",
            effective: "zh",
            revision: 1,
            state: "ready",
            review: confirm.id,
            lines: ["检测 A: 7 units."],
          },
        ],
      },
    ],
  });
  const late = await mutate(db, mei, "mei", "late", {
    ...request,
    language: "ar",
  });
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document,
    revision: 2,
  });
  await translateGuide(db, late.id);
  expect((await insights(db, mei, "mei")).runs[0]?.translations).toEqual([]);
  await expect(
    mutate(db, mei, "mei", "reviewed", review),
  ).rejects.toMatchObject({ status: 404 });
  expect(
    await db
      .prepare("SELECT state FROM guide_translations WHERE id=?")
      .bind(late.id)
      .first("state"),
  ).toBe("superseded");
});

it("falls back to the exact original when an excerpt is outside the local glossary", async () => {
  const { db, storage, mei, id } = await submitted();
  const { id: snapshot } = await mutate(db, mei, "mei", "review", {
    kind: "review",
    document: id,
    date: "2026-11-14",
    revision: 1,
    quote: "Sample report on 2026-11-14.",
  });
  await creditFixture(db, mei, "evt", "payment");
  const run = await mutate(db, mei, "mei", "guide", {
    kind: "guide",
    snapshot,
    price: 1,
    language: "en",
    version: "simulation-v1",
  });
  await runGuide(db, run.id, storage);
  const artifact = (await insights(db, mei, "mei")).runs[0]?.artifact ?? "";
  const job = await mutate(db, mei, "mei", "zh", {
    kind: "translateGuide",
    artifact,
    language: "zh",
  });
  const { translateGuide } = await import("@workers/workflows/translation");
  await translateGuide(db, job.id);
  expect((await insights(db, mei, "mei")).runs[0]).toMatchObject({
    citations: [{ quote: "Sample report on 2026-11-14." }],
    translations: [
      {
        state: "fallback",
        source: "und",
        effective: "original",
        requested: "zh",
        reason: "outside-glossary",
        lines: [],
      },
    ],
  });
});

it("survives publication interruption after R2 and concurrent replay without duplicate artifacts, objects or settlement", async () => {
  const { db, mei, storage, input, sqlite } = await ready();
  await creditFixture(db, mei, "retry", "payment");
  const { id } = await mutate(db, mei, "mei", "reserve", input);
  sqlite.run(
    "CREATE TRIGGER interrupt_publish BEFORE INSERT ON ai_artifacts BEGIN SELECT RAISE(ABORT,'interrupted'); END",
  );
  await expect(runGuide(db, id, storage)).rejects.toThrow();
  const list = async () =>
    (await storage.list({ prefix: "cases/mei/artifacts/" })).objects;
  expect(await list()).toHaveLength(1);
  expect((await insights(db, mei, "mei")).runs[0]?.state).toBe("reserved");
  sqlite.run("DROP TRIGGER interrupt_publish");
  await Promise.all([runGuide(db, id, storage), runGuide(db, id, storage)]);
  const [artifact] = (
    await db
      .prepare(
        "SELECT id,payload_key,payload_digest,citations FROM ai_artifacts",
      )
      .all<{
        id: string;
        payload_key: string;
        payload_digest: string;
        citations: string;
      }>()
  ).results;
  if (!artifact) throw new Error("Missing guide");
  const { verifiedBytes } = await import("~/lib/v2/records.server");
  const body = await verifiedBytes(storage, {
    object_key: artifact.payload_key,
    digest: artifact.payload_digest,
  });
  expect(JSON.parse(new TextDecoder().decode(body))).toMatchObject({
    run: id,
    snapshot: input.snapshot,
    language: "en",
    generation: 1,
    citations: JSON.parse(artifact.citations),
  });
  expect(await list()).toEqual([
    {
      key:
        "cases/mei/artifacts/" +
        artifact.id +
        "/" +
        artifact.payload_digest +
        "/payload.json",
    },
  ]);
  expect(
    await db
      .prepare("SELECT count(*) n FROM credit_ledger WHERE id LIKE 'settle:%'")
      .first("n"),
  ).toBe(1);
  expect((await insights(db, mei, "mei")).available).toBe(0);
});

it("withholds an in-flight R2 payload if a source is withdrawn before publication", async () => {
  const { db, mei, storage, input, id: document } = await ready();
  await creditFixture(db, mei, "race", "payment");
  const { id } = await mutate(db, mei, "mei", "reserve", input);
  const race = {
    ...storage,
    put: async (key: string, bytes: Uint8Array) => {
      await storage.put(key, bytes);
      await mutate(db, mei, "mei", "stop", {
        kind: "withdraw",
        document,
        revision: 2,
      });
    },
  } as unknown as R2Bucket;
  await runGuide(db, id, race);
  await runGuide(db, id, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ state: "superseded", artifact: null }],
  });
  expect(
    await db.prepare("SELECT count(*) n FROM ai_artifacts").first("n"),
  ).toBe(0);
});

it("blocks rendering after payload corruption, keeps the confirmed text and enumerates all private files on erasure", async () => {
  const { db, mei, input, storage, sqlite } = await ready();
  const { renderGuide } = await import("@workers/workflows/pdf");
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  await creditFixture(db, mei, "once", "payment");
  const { id } = await mutate(db, mei, "mei", "reserve", input);
  await runGuide(db, id, storage);
  const row = await db
    .prepare("SELECT id,payload_key FROM ai_artifacts")
    .first<{ id: string; payload_key: string }>();
  if (!row) throw new Error("Missing result");
  await storage.put(row.payload_key, new TextEncoder().encode("{}"));
  await expect(renderGuide({ DB: db, R2: storage }, row.id)).rejects.toThrow();
  expect((await insights(db, mei, "mei")).runs[0]?.citations).toHaveLength(1);
  expect((await storage.list({ prefix: "cases/mei/" })).objects).toHaveLength(
    3,
  );
  await requestErasure(db, mei, "mei");
  expect(
    await db.prepare("SELECT count(*) n FROM erasure_manifest").first("n"),
  ).toBe(3);
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  await reconcileErasure(db, storage, "mei");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  await runGuide(db, id, storage);
  expect((await storage.list({ prefix: "cases/mei/" })).objects).toHaveLength(
    0,
  );
});

it("keeps dated guides with every cited decision still authorized through pending, failed and successful replacements", async () => {
  const { db, mei, input, id, storage, file } = await ready();
  const { acceptUpload, completeIngestion } = await import(
    "~/lib/v2/records.server"
  );
  const { failGuide } = await import("~/lib/v2/analysis.server");
  await creditFixture(db, mei, "grant", "payment");
  const { id: run } = await mutate(db, mei, "mei", "guide", input);
  await runGuide(db, run, storage);
  const prior = (await insights(db, mei, "mei")).runs[0];
  if (!prior?.artifact) throw new Error("Missing prior guide");
  const { id: second } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "another",
    file,
  );
  await completeIngestion(db, storage, second);
  const review = {
    kind: "review",
    document: second,
    revision: 1,
    date: "2026-11-14",
    quote: "Sample report on 2026-11-14.",
  } as const;
  await mutate(db, mei, "mei", "new", review);
  const history = async () =>
    (await insights(db, mei, "mei")).runs.find((row) => row.id === run);
  const old = {
    historical: true,
    pdf: null,
    translations: [],
    artifact: prior.artifact,
    published: prior.published,
    citations: prior.citations,
  };
  expect(await history()).toMatchObject(old);
  await expect(
    mutate(db, mei, "mei", "stale-language", {
      kind: "translateGuide",
      language: "zh",
      artifact: prior.artifact,
    }),
  ).rejects.toMatchObject({ status: 404 });
  const open = async () => {
    const row = (await insights(db, mei, "mei")).runs.find(
      (r) => r.state === "reserved",
    );
    if (!row) throw new Error("Missing replacement");
    return row.id;
  };
  await failGuide(db, await open());
  expect(await history()).toMatchObject(old);
  await mutate(db, mei, "mei", "replace", { ...review, revision: 2 });
  await runGuide(db, await open(), storage);
  expect(await history()).toMatchObject(old);
  const latest = (await insights(db, mei, "mei")).runs[0];
  expect(latest?.artifact).not.toBe(prior.artifact);
  expect(latest?.citations).toHaveLength(2);
  await mutate(db, mei, "mei", "remove", {
    kind: "dispute",
    document: id,
    revision: 2,
  });
  expect((await history())?.citations).toEqual([]);
  await mutate(db, mei, "mei", "return", {
    kind: "review",
    document: id,
    revision: 3,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  });
  expect((await history())?.citations).toEqual([]);
});

it("rejects personal-only guide admission and rechecks condition revisions without extra charges", async () => {
  const { db, mei, kai, storage, input } = await ready();
  const condition = {
    kind: "condition",
    confirmed: true,
    revision: 0,
    selection: { provenance: "personal", label: "Personal sample" },
  } as const;
  const standalone = await mutate(db, kai, "kai", "standalone", condition);
  await creditFixture(db, kai, "one", "one");
  await expect(
    mutate(db, kai, "kai", "unsupported", {
      ...input,
      snapshot: standalone.id,
    }),
  ).rejects.toMatchObject({ status: 409 });
  expect((await insights(db, kai, "kai")).available).toBe(1);
  await creditFixture(db, mei, "two", "two");
  const paid = await mutate(db, mei, "mei", "paid", input);
  await runGuide(db, paid.id, storage);
  const first = await mutate(db, mei, "mei", "condition", {
    ...condition,
    revision: 1,
  });
  await mutate(db, mei, "mei", "same", { ...condition, revision: 2 });
  expect((await insights(db, mei, "mei")).runs).toHaveLength(2);
  const second = await mutate(db, mei, "mei", "condition-changed", {
    ...condition,
    revision: 2,
    selection: { provenance: "unknown" },
  });
  await runGuide(db, "refresh-" + first.id, storage);
  await runGuide(db, "refresh-" + second.id, storage);
  const state = await insights(db, mei, "mei");
  expect(state).toMatchObject({
    available: 0,
    runs: [
      { snapshot: second.id, state: "published", price: 0 },
      { snapshot: first.id, state: "superseded" },
      { state: "published", price: 1 },
    ],
  });
  expect(JSON.stringify(state)).not.toContain(condition.selection.label);
});

async function repeatedGuide() {
  const f = await submitted();
  const { acceptUpload, completeIngestion } = await import(
    "~/lib/v2/records.server"
  );
  const { db, mei, storage } = f;
  const quote = "2026-07-12 | Sample | 7.20 | mg/L | uncertain";
  const prefix = "📎 " + quote + "\r\nSecond ";
  const { id: document } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "again",
    new File([prefix + quote + " Private margin"], "repeat.txt", {
      type: "text/plain",
    }),
  );
  await completeIngestion(db, storage, document);
  const start = Array.from(prefix).length;
  const { id: snapshot } = await mutate(db, mei, "mei", "review", {
    kind: "review",
    document,
    revision: 1,
    date: "2026-07-13",
    quote,
    quoteStart: start,
  });
  await creditFixture(db, mei, "credit", "payment");
  const { id: run } = await mutate(db, mei, "mei", "guide", {
    kind: "guide",
    snapshot,
    language: "en",
    price: 1,
    version: "simulation-v1",
  });
  const damage = () =>
    f.sqlite.run("UPDATE care_documents SET extracted=? WHERE id=?", [
      prefix + "changed",
      document,
    ]);
  return { ...f, snapshot, start, run, damage, document, quote };
}

it("binds guide disclosure to the selected occurrence and original omissions without revealing omitted text", async () => {
  const { db, storage, mei, snapshot, start, run, quote, id, sqlite } =
    await repeatedGuide();
  await runGuide(db, run, storage);
  const guide = (await insights(db, mei, "mei")).runs[0];
  expect(guide).toMatchObject({
    omitted: 1,
    citations: [
      {
        decision: snapshot,
        quote,
        helper: 0,
        start,
        revision: 2,
        reported: 0,
        uncertain: 1,
      },
    ],
  });
  expect(JSON.stringify(guide)).not.toContain("Private margin");
  expect(JSON.stringify(guide)).not.toContain(id);
  await mutate(db, mei, "mei", "include", {
    kind: "review",
    document: id,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  });
  const history = (await insights(db, mei, "mei")).runs;
  expect(history[1]).toMatchObject({
    historical: true,
    omitted: 1,
    citations: guide?.citations,
  });
  await runGuide(db, history[0]?.id ?? "", storage);
  expect((await insights(db, mei, "mei")).runs[0]).toMatchObject({
    omitted: 0,
    price: 0,
  });
  sqlite.run(
    "DROP TRIGGER snapshot_fixed; UPDATE patient_snapshots SET manifest=json_set(manifest,'$.accepted[0].authority','helper')",
  );
  expect(
    (await insights(db, mei, "mei")).runs.every(
      (r) => !r.citations.length && r.omitted === null,
    ),
  ).toBe(true);
});

it("releases once when only the other copy remains and rejects direct publication", async () => {
  const { db, storage, mei, run, damage, document, quote, snapshot, sqlite } =
    await repeatedGuide();
  damage();
  expect(() =>
    sqlite.run(
      "INSERT INTO ai_artifacts(id,run,citations,published,payload_key,payload_digest) VALUES('a',?,?,unixepoch(),?,?)",
      [
        run,
        JSON.stringify([
          {
            document,
            decision: snapshot,
            date: "2026-07-13",
            quote,
            helper: 0,
          },
        ]),
        "cases/mei/artifacts/a/" + "f".repeat(64) + "/payload.json",
        "f".repeat(64),
      ],
    ),
  ).toThrow(/stale_case/);
  await runGuide(db, run, storage);
  await runGuide(db, run, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ state: "failed", citations: [] }],
  });
  expect(
    (await storage.list({ prefix: "cases/mei/artifacts/" })).objects,
  ).toHaveLength(0);
});

it("withholds current derivatives and citations when only the other occurrence survives", async () => {
  const { db, mei, storage, run, damage } = await repeatedGuide();
  await runGuide(db, run, storage);
  const artifact = (await insights(db, mei, "mei")).runs[0]?.artifact ?? "";
  await mutate(db, mei, "mei", "compare", {
    kind: "translateGuide",
    artifact,
    language: "zh",
  });
  damage();
  expect((await insights(db, mei, "mei")).runs[0]).toMatchObject({
    citations: [],
    translations: [],
    pdf: null,
    omitted: null,
  });
  expect(await db.prepare("SELECT id FROM current_guides").first()).toBeNull();
});

it("declines paid admission before reservation if an immutable source no longer matches its reviewed digest", async () => {
  const { db, mei, sqlite, input } = await ready();
  await creditFixture(db, mei, "credit", "payment");
  sqlite.run("UPDATE care_documents SET digest='changed'");
  await expect(mutate(db, mei, "mei", "reserve", input)).rejects.toMatchObject({
    status: 409,
  });
  expect(await insights(db, mei, "mei")).toMatchObject({
    snapshot: null,
    available: 1,
    runs: [],
  });
  expect(
    await db.prepare("SELECT id FROM credit_ledger WHERE amount<0").first(),
  ).toBeNull();
});

it("audits a withdrawn guide against its historical decisions and rejects altered citations", async () => {
  const { db, mei, storage, run, document, sqlite } = await repeatedGuide();
  await runGuide(db, run, storage);
  await mutate(db, mei, "mei", "remove", {
    kind: "withdraw",
    document,
    revision: 2,
  });
  const { verifyGuideCitations } = await import(
    "../scripts/v2/verify-review-locations.mjs"
  );
  expect(await verifyGuideCitations(db)).toEqual({ guides: 1, citations: 1 });
  sqlite.run(
    "DROP TRIGGER fixed_guide; UPDATE ai_artifacts SET citations=json_set(citations,'$[0].helper',1)",
  );
  await expect(verifyGuideCitations(db)).rejects.toThrow(/guide citations/i);
});

async function heldGuide(database?: import("sql.js").Database) {
  const f = await ready(database);
  const { db, mei, input, sqlite } = f;
  await creditFixture(db, mei, "credit", "1");
  const { id: run } = await mutate(db, mei, "mei", "buy", input);
  const started = await db
    .prepare("SELECT recorded FROM care_events WHERE id=?")
    .bind(run)
    .first<number>("recorded");
  if (!started) throw new Error("Missing guide event");
  const advance = (seconds: number) =>
    sqlite.create_function("unixepoch", () => started + seconds);
  return { ...f, run, advance };
}

it("expires a stranded reservation once on schedule and offers only a free retry for that snapshot", async () => {
  const { db, mei, storage, run, input, advance } = await heldGuide();
  const { default: ops } = await import("@workers/ops");
  const { health } = await import("~/lib/v2/repair.server");
  const dispatched: string[] = [];
  const workflow = {
    createBatch: async (items: { id: string }[]) =>
      dispatched.push(...items.map((i) => i.id)),
  };
  const env = {
    DB: db,
    ENVIRONMENT: "development",
    CARE_SPACE_MODE: "fixture",
    ANALYSIS_WORKFLOW: workflow,
    DOCUMENT_WORKFLOW: workflow,
    RENDER_WORKFLOW: workflow,
    CARE_CASE_ROOM: {
      getByName: () => ({ fetch: async () => new Response() }),
    },
  } as unknown as Parameters<typeof ops.scheduled>[1];
  const tick = () => ops.scheduled({} as ScheduledController, env);
  advance(899);
  await tick();
  expect(dispatched).toEqual([run]);
  expect((await insights(db, mei, "mei")).available).toBe(0);
  advance(900);
  expect(await health(db)).toMatchObject({ expiredGuides: 1, unsettled: 0 });
  await Promise.all([tick(), tick()]);
  await runGuide(db, run, storage);
  expect(dispatched).toEqual([run]);
  expect(await health(db)).toMatchObject({
    reserved: 0,
    expiredGuides: 0,
    unsettled: 0,
  });
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ id: run, state: "interrupted", timedOut: 1, recoverable: 1 }],
  });
  expect((await mutate(db, mei, "mei", "buy", input)).id).toBe(run);
  await expect(
    mutate(db, mei, "mei", "buy-again", { ...input, language: "ar" }),
  ).rejects.toMatchObject({ status: 409 });
  const retry = await mutate(db, mei, "mei", "free", { kind: "recover", run });
  await runGuide(db, retry.id, storage);
  advance(1900);
  await tick();
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [
      { state: "published", price: 0 },
      { state: "interrupted", recoverable: 0 },
    ],
  });
  expect(
    await db.prepare("SELECT count(*) n FROM credit_ledger").first("n"),
  ).toBe(3);
});

it("fences a delayed R2 publication exactly at expiry even before Ops runs", async () => {
  const { db, mei, storage, run, advance, sqlite } = await heldGuide();
  const original = storage.put.bind(storage);
  storage.put = (async (...args: Parameters<typeof storage.put>) => {
    const saved = await original(...args);
    advance(900);
    return saved;
  }) as typeof storage.put;
  await runGuide(db, run, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ state: "interrupted", timedOut: 1, citations: [] }],
  });
  expect(await db.prepare("SELECT id FROM ai_artifacts").first()).toBeNull();
  expect(() =>
    sqlite.run("UPDATE ai_runs SET state='reserved' WHERE id=?", [run]),
  ).toThrow();
});

it("prevents missing or misattributed holds from minting credits or publishing a guide", async () => {
  const { db, storage, run, advance, sqlite } = await heldGuide();
  const { health } = await import("~/lib/v2/repair.server");
  expect(() =>
    sqlite.run("UPDATE guide_deadlines SET deadline=deadline+600"),
  ).toThrow();
  expect(() => sqlite.run("DELETE FROM guide_deadlines")).toThrow();
  expect(() =>
    sqlite.run("INSERT INTO credit_ledger VALUES(?, 'kai',1,?,unixepoch())", [
      "settle:" + run,
      "interrupted:" + run,
    ]),
  ).toThrow();
  sqlite.run(
    "DROP TRIGGER ledger_append_only; UPDATE credit_ledger SET payer='kai' WHERE id LIKE 'reserve:%'",
  );
  await runGuide(db, run, storage);
  expect(await db.prepare("SELECT id FROM ai_artifacts").first()).toBeNull();
  advance(901);
  const { reconcileGuides } = await import("~/lib/v2/repair.server");
  await reconcileGuides(db);
  expect(await health(db)).toMatchObject({
    reserved: 1,
    expiredGuides: 1,
    unsettled: 1,
  });
  expect(
    await db
      .prepare("SELECT id FROM credit_ledger WHERE id LIKE 'settle:%'")
      .first(),
  ).toBeNull();
});

it("keeps the original deadline across upgrade and rolls back a timeout if settlement fails", async () => {
  const { default: initSqlJs } = await import("sql.js");
  const { loadMigrations, replayMigrationFiles } = await import(
    "./utils/migration-runner"
  );
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  const files = await loadMigrations("drizzle/v2");
  const target = files.findIndex((f) => f.name === "0045_guide_deadlines.sql");
  expect(target).toBe(45);
  await replayMigrationFiles((sql) => sqlite.exec(sql), files.slice(0, target));
  const { db, mei, run, advance } = await heldGuide(sqlite);
  advance(950);
  await replayMigrationFiles(
    (sql) => sqlite.exec(sql),
    files.slice(target, target + 1),
  );
  expect(
    await db
      .prepare(
        "SELECT unixepoch()-deadline AS overdue FROM guide_deadlines WHERE run=?",
      )
      .bind(run)
      .first("overdue"),
  ).toBe(50);
  // Keep the 0045 backfill assertion independent of the current health query.
  await replayMigrationFiles(
    (sql) => sqlite.exec(sql),
    files.slice(target + 1),
  );
  const { reconcileGuides, health } = await import("~/lib/v2/repair.server");
  expect(await health(db)).toMatchObject({ expiredGuides: 1 });
  sqlite.run(
    "CREATE TRIGGER fail_refund BEFORE INSERT ON credit_ledger BEGIN SELECT RAISE(ABORT,'unavailable'); END",
  );
  await expect(reconcileGuides(db)).rejects.toThrow();
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 0,
    runs: [{ id: run, state: "reserved", timedOut: 0 }],
  });
  sqlite.run("DROP TRIGGER fail_refund");
  await reconcileGuides(db);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ id: run, state: "interrupted", timedOut: 1 }],
  });
});

it("keeps withdrawal available without issuing a refund on a missing debit", async () => {
  const { db, mei, sqlite, id, run } = await heldGuide();
  sqlite.run(
    "DROP TRIGGER ledger_no_delete; DELETE FROM credit_ledger WHERE id LIKE 'reserve:%'",
  );
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document: id,
    revision: 2,
  });
  expect(await insights(db, mei, "mei")).toMatchObject({
    snapshot: null,
    available: 1,
    runs: [{ id: run, state: "superseded" }],
  });
  const { health } = await import("~/lib/v2/repair.server");
  expect(await health(db)).toMatchObject({ reserved: 0, unsettled: 1 });
});

it("audits timed out, paid and free generations after recovery and detects changed financial effects", async () => {
  const { db, mei, sqlite, advance, run, storage } = await heldGuide();
  const { reconcileGuides } = await import("~/lib/v2/repair.server");
  const { verifyGuideLedger } = await import(
    "../scripts/v2/verify-guide-ledger.mjs"
  );
  const audit = () =>
    verifyGuideLedger(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  advance(910);
  await reconcileGuides(db);
  const retry = await mutate(db, mei, "mei", "free", { kind: "recover", run });
  await runGuide(db, retry.id, storage);
  expect(await audit()).toMatchObject({
    paid: 1,
    free: 1,
    released: 1,
    timedOut: 1,
  });
  for (const damage of [
    "UPDATE credit_ledger SET effect='published:'||substr(id,8) WHERE id LIKE 'settle:%'",
    "UPDATE credit_ledger SET amount=0 WHERE id LIKE 'settle:%'",
    "UPDATE credit_ledger SET payer='kai' WHERE id LIKE 'reserve:%'",
    "UPDATE guide_deadlines SET deadline=deadline+1",
    "UPDATE guide_deadlines SET timed_out=deadline-1 WHERE timed_out IS NOT NULL",
  ]) {
    sqlite.run(
      "SAVEPOINT clean; DROP TRIGGER ledger_append_only; DROP TRIGGER protect_guide_deadline; " +
        damage,
    );
    await expect(audit()).rejects.toThrow(/guide ledger/i);
    sqlite.run("ROLLBACK TO clean; RELEASE clean");
  }
});

it("rejects a changed guide while Gemini is preparing questions and discards the late response", async () => {
  const { visitQuestions } = await import("~/lib/v2/gemini.server");
  const { db, mei, input, storage, id: document } = await ready();
  await creditFixture(db, mei, "ev", "payment");
  const { id } = await mutate(db, mei, "mei", "create", input);
  await runGuide(db, id, storage);
  const guide = (await insights(db, mei, "mei")).runs[0]!;
  const c = guide.citations[0]!;
  const data = {
    text: c.quote,
    source: { artifact: guide.artifact, decision: c.decision },
    language: "en",
    consent: true,
  };
  const env = { GEMINI_API_KEY: "fake-key", GEMINI_MODEL: "gemini-4-hydrogen" };
  const questions = [{ quote: "Test A", question: "What is Test A?" }];
  const reply = async () =>
    Response.json({
      candidates: [
        {
          finishReason: "STOP",
          content: { parts: [{ text: JSON.stringify({ questions }) }] },
        },
      ],
    });
  expect(await visitQuestions(db, mei, "mei", data, env, reply)).toEqual({
    questions,
  });
  await expect(
    visitQuestions(
      db,
      mei,
      "mei",
      { ...data, text: "a different excerpt" },
      env,
      reply,
    ),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    visitQuestions(db, mei, "mei", data, env, async () => {
      await mutate(db, mei, "mei", "withdraw", {
        kind: "withdraw",
        document,
        revision: 2,
      });
      return reply();
    }),
  ).rejects.toMatchObject({ status: 404 });
});
