// @vitest-environment node
import { expect, it } from "vitest";
import { parseRecordLabs } from "~/lib/v2/record-lab-parser";

it("keeps precise printed rows and absolute Unicode spans without guessing dates or numbers", () => {
  const quote =
    "🧪\r\nHER2: Positive (3+)\r\nPD-L1 (TPS): 60%\nPSA < 0.05 ng/mL\nCA 19-9 > 1000 U/mL\n2026-01-02 | Hb | 7.00 | g/dL | uncertain\n2026-02-03 WBC\t8.00\tK/uL H (2-5)\nNa 1,234 mg\nK 3\nHb 8 mg 9-2";
  const rows = parseRecordLabs(quote, 10);
  expect(rows.map((r) => r.token)).toEqual([
    "Positive (3+)",
    "60",
    "< 0.05",
    "> 1000",
    "7.00",
    "8.00",
  ]);
  expect(rows[0]).toMatchObject({ start: 13, kind: "qualitative", date: null });
  expect(rows[2]).toMatchObject({ kind: "bound", value: 0.05 });
  expect(rows[4]).toMatchObject({ date: "2026-01-02", uncertain: true });
  expect(rows[5]).toMatchObject({
    low: 2,
    high: 5,
    flag: "H",
    date: "2026-02-03",
  });
  for (const r of rows)
    expect(
      Array.from(quote)
        .slice(r.start - 10, r.end - 10)
        .join(""),
    ).toBe(r.quote);
});

import { mutate } from "~/lib/v2/care.server";
import { extractRecord, readFindings } from "~/lib/v2/record-extract.server";
import { google, insightCase } from "./mocks/insight-case";

it("publishes only current reviewed rows atomically and preserves an empty run version", async () => {
  const { ctx, document, snapshot, db, mei } = await insightCase();
  const input = {
    key: "extract",
    snapshot,
    revision: 2,
    decision: snapshot,
    prior: null,
    language: "en",
    consent: true,
  };
  const result = {
    labs: [{ quote: "HER2: Positive (3+)", offset: 0 }],
    events: [
      { quote: "2026-01-03 Biopsy pending", offset: 20, type: "pathology" },
    ],
  };
  const read = () => readFindings(ctx);
  expect((await read()).sources[0]?.labs.map((r) => r.name)).toEqual(["HER2"]);
  const { id } = await extractRecord(ctx, document, input, google(result));
  expect((await read()).sources[0]).toMatchObject({
    version: id,
    events: [{ date: "2026-01-03" }],
  });
  await expect(
    extractRecord(
      ctx,
      document,
      { ...input, key: "bad", prior: id },
      google({ ...result, labs: [{ quote: "PSA 80 ng/mL", offset: 0 }] }),
    ),
  ).rejects.toMatchObject({ status: 502 });
  const empty = { labs: [], events: [] };
  const next = await extractRecord(
    ctx,
    document,
    { ...input, key: "again", prior: id },
    google(empty),
  );
  expect((await read()).sources[0]).toMatchObject({
    version: next.id,
    events: [],
  });
  await expect(
    extractRecord(
      ctx,
      document,
      { ...input, key: "late", prior: next.id },
      google(empty, () =>
        mutate(db, mei, "mei", "withdraw", {
          kind: "withdraw",
          document,
          revision: 2,
        }),
      ),
    ),
  ).rejects.toMatchObject({ status: 409 });
  expect((await read()).sources).toEqual([]);
});

import { visitQuestions } from "~/lib/v2/gemini.server";
import { resolveRecord } from "~/lib/v2/record-resolution.server";
import { acceptUpload, completeIngestion } from "~/lib/v2/records.server";

it("preserves prior findings through a different native upload and shares the visit quota", async () => {
  const { ctx, db, storage, mei, document, snapshot } = await insightCase();
  const data = {
    snapshot,
    decision: snapshot,
    key: "extract",
    language: "en",
    consent: true,
    prior: null,
    revision: 2,
  };
  const provider = google({
    labs: [],
    events: [
      { quote: "2026-01-03 Biopsy pending", offset: 20, type: "pathology" },
    ],
  });
  await expect(
    extractRecord(ctx, document, { ...data, consent: false }, provider),
  ).rejects.toMatchObject({ status: 400 });
  const run = await extractRecord(ctx, document, data, provider);
  const { id } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "auto",
    new File(
      ["Report date: 2026-04-02\r\nCEA 0 ng/mL\r\nCEA 0 ng/mL"],
      "lab.txt",
      { type: "text/plain" },
    ),
  );
  await completeIngestion(db, storage, id);
  expect((await readFindings(ctx)).sources).toHaveLength(1);
  await resolveRecord(db, id);
  const view = await readFindings(ctx);
  expect(
    view.sources.find((s) => s.decision === snapshot)?.events,
  ).toHaveLength(1);
  const labs = view.sources.find((s) => s.document === id)?.labs;
  expect(labs).toHaveLength(2);
  expect(labs?.[0]?.start).not.toEqual(labs?.[1]?.start);
  const q = google({
    questions: [
      { quote: "practice", question: "Could we review my practice diary?" },
    ],
  });
  for (let i = 0; i < 5; i++)
    await visitQuestions(
      db,
      mei,
      "mei",
      { text: "practice", language: "en", consent: true },
      q.env,
      q.send,
    );
  await expect(
    extractRecord(
      ctx,
      document,
      { ...data, snapshot: view.snapshot, prior: run.id, key: "second" },
      provider,
    ),
  ).rejects.toMatchObject({ status: 429 });
});
it("blocks acute sources and aborts both batches on a failed second insert", async () => {
  const { ctx, document, snapshot, sqlite } = await insightCase();
  const data = {
    snapshot,
    decision: snapshot,
    key: "first",
    language: "en",
    consent: true,
    prior: null,
    revision: 2,
  };
  const provider = google({
    labs: [{ quote: "HER2: Positive (3+)", offset: 0 }],
    events: [
      { quote: "2026-01-03 Biopsy pending", offset: 20, type: "pathology" },
    ],
  });
  const run = await extractRecord(ctx, document, data, provider);
  sqlite.run(
    "CREATE TRIGGER interrupt_event BEFORE INSERT ON clinical_timeline_events BEGIN SELECT RAISE(ABORT,'interruption'); END",
  );
  await expect(
    extractRecord(
      ctx,
      document,
      { ...data, key: "two", prior: run.id },
      provider,
    ),
  ).rejects.toThrow();
  expect((await readFindings(ctx)).sources[0]).toMatchObject({
    version: run.id,
    events: [{ title: "2026-01-03 Biopsy pending" }],
  });
  const urgent = await insightCase("I cannot breathe");
  await expect(
    extractRecord(
      urgent.ctx,
      urgent.document,
      { ...data, snapshot: urgent.snapshot, decision: urgent.snapshot },
      provider,
    ),
  ).rejects.toMatchObject({ status: 422 });
});

it("omits narrative, ambiguous grouped digits and contradictory duplicate flags", () => {
  expect(
    parseRecordLabs(
      "Take 5 mg\nAge 55 years\nHb 1 234 mg\nBiopsy pending\nWBC 8 mg H (2-5) L",
      0,
    ),
  ).toEqual([]);
});

it("resolves legacy excerpts only at a unique absolute position and performs read-only parsing", async () => {
  const { ctx, sqlite, quote } = await insightCase();
  // Reconstruct pre-manifest shape in a disposable fixture.
  sqlite.run(
    "DROP TRIGGER decision_fixed; DROP TRIGGER snapshot_fixed; UPDATE record_decisions SET details=NULL; UPDATE patient_snapshots SET manifest=NULL;",
  );
  const changes = () => sqlite.exec("SELECT total_changes()")[0]?.values;
  const before = changes();
  for (let i = 0; i < 2; i++) {
    const row = (await readFindings(ctx)).sources[0];
    expect(row?.labs).toHaveLength(1);
    expect(row?.start).toEqual(
      Array.from("🧪 2026-01-04\nPSA 80 ng/mL\n").length,
    );
  }
  expect(changes()).toEqual(before);
  sqlite.run("UPDATE record_decisions SET quote='e'");
  expect(quote.match(/e/g)?.length).toBeGreaterThan(1);
  expect((await readFindings(ctx)).sources[0]).toMatchObject({
    start: null,
    labs: [],
  });
});
