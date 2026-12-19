// @vitest-environment node

import { expect, it, vi } from "vitest";
import { creditFixture, insights, runGuide } from "~/lib/v2/analysis.server";
import { mutate } from "~/lib/v2/care.server";
import { sourceDates } from "~/lib/v2/evidence";
import { guideCitations } from "~/lib/v2/guide-evidence";
import { readCaseLabs } from "~/lib/v2/labs.server";
import { selectRecordDate } from "~/lib/v2/record-dates.server";
import { filenameDate, recordDate } from "~/lib/v2/record-library";
import { restoreName } from "~/lib/v2/record-names.server";
import { parseTranscription, readPhoto } from "~/lib/v2/record-ocr.server";
import { resolveRecord } from "~/lib/v2/record-resolution.server";
import {
  acceptUpload,
  completeIngestion,
  hash,
  readRecords,
} from "~/lib/v2/records.server";
import { confirmedManager } from "./mocks/care-space";
import { submitted } from "./mocks/v2-records";

const env = { GEMINI_API_KEY: "test", GEMINI_MODEL: "gemini-4-hydrogen" };
const raw = {
  text: "示例医院\n检验报告\n报告日期 2026-09-19\nTest item 3 units",
  title: "检验报告",
  reportDate: "2026-09-19",
  hospital: "示例医院",
  findings: ["Test item 3 units", "invented"],
};
const reply = () =>
  Response.json({
    candidates: [
      {
        finishReason: "STOP",
        content: { parts: [{ text: JSON.stringify(raw) }] },
      },
    ],
  });
async function setup() {
  const f = await submitted();
  const photo = new File(
    [
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    ],
    "示例 - 2026 0919.png",
    { type: "image/png" },
  );
  const { id } = await acceptUpload(
    f.db,
    f.storage,
    f.mei,
    "mei",
    "picture",
    photo,
  );
  await completeIngestion(f.db, f.storage, id);
  const run = (send: typeof fetch, actor = f.mei, consent = true) =>
    readPhoto(f.db, f.storage, actor, "mei", id, { consent }, env, send);
  return { ...f, photo, id, run };
}
it("keeps titles and dates grounded in the transcription and rejects invalid calendar dates", () => {
  expect(
    parseTranscription({
      ...raw,
      hospital: "made up",
      reportDate: "2024-06-02",
    }).index,
  ).toMatchObject({
    hospital: "",
    reportDate: "",
    findings: ["Test item 3 units"],
  });
  expect(filenameDate("2026 0919.jpg")).toBe("2026-09-19");
  expect(filenameDate("2026 0231.jpg")).toBeUndefined();
});
it("restores a missing filename only on an exact patient match and never overwrites", async () => {
  const { db, photo, mei, kai, id, sqlite } = await setup();
  const match = {
    digest: await hash(await photo.arrayBuffer()),
    name: photo.name,
    size: photo.size,
  };
  expect((await readRecords(db, mei, "mei")).documents[0]).toMatchObject({
    filename: photo.name,
    byteSize: photo.size,
  });
  sqlite.run(
    "UPDATE care_documents SET filename=NULL,byte_size=NULL WHERE id=?",
    [id],
  );
  await expect(restoreName(db, kai, "mei", match)).rejects.toMatchObject({
    status: 404,
  });
  await expect(
    restoreName(db, mei, "mei", { ...match, digest: "a".repeat(64) }),
  ).rejects.toMatchObject({ status: 404 });
  expect(await restoreName(db, mei, "mei", match)).toEqual({ id });
  await expect(
    restoreName(db, mei, "mei", { ...match, name: "different" }),
  ).rejects.toMatchObject({ status: 404 });
});
it("requires patient opt-in and publishes a verified, unconfirmed extraction only once", async () => {
  const f = await setup();
  const { db, mei, id, run, lin } = f;
  await confirmedManager(f);
  const send = vi.fn(async () => reply());
  await expect(run(send, lin)).rejects.toMatchObject({ status: 404 });
  await expect(run(send, mei, false)).rejects.toMatchObject({ status: 400 });
  await expect(
    run(async () => new Response(null, { status: 503 })),
  ).rejects.toMatchObject({ status: 502 });
  await run(async () => {
    await expect(run(send)).rejects.toMatchObject({ status: 404 });
    return send();
  });
  await expect(run(send)).rejects.toMatchObject({ status: 404 });
  expect(send).toHaveBeenCalledTimes(1);
  const { documents, snapshot } = await readRecords(db, mei, "mei");
  expect(documents[0]).toMatchObject({
    status: "review",
    revision: 2,
    index: {
      title: raw.title,
      hospital: raw.hospital,
      reportDate: raw.reportDate,
      findings: [raw.findings[0]],
    },
    extracted: raw.text,
  });
  expect(snapshot?.sources ?? []).toEqual([]);
  await mutate(db, mei, "mei", "checked", {
    kind: "review",
    document: id,
    revision: 2,
    date: raw.reportDate,
    quote: "Test item 3 units",
  });
  expect((await readRecords(db, mei, "mei")).documents[0]?.status).toBe(
    "accepted",
  );
});
it("discards the response on loss of access", async () => {
  const { db, sqlite, id, run } = await setup();
  await expect(
    run(async () => {
      sqlite.run("DELETE FROM session WHERE id='mei'");
      return reply();
    }),
  ).rejects.toMatchObject({ status: 404 });
  expect(
    await db
      .prepare(
        "SELECT status,extracted,ocr_token FROM care_documents WHERE id=?",
      )
      .bind(id)
      .first(),
  ).toEqual({ status: "original", extracted: null, ocr_token: null });
});

function selected(text: string, indexed?: string) {
  return selectRecordDate(text, sourceDates(text), indexed);
}
it("uses the labeled report occurrence ahead of an exam, a model date and a filename", () => {
  const prefix =
    "📄 出生日期：1970-01-02\n检查时间：2025-09-02\n打印日期：2025-09-03\n报告日期：";
  const result = selected(`${prefix}2025-09-03 10:12:30`, "2025-09-02");
  expect(result).toMatchObject({
    kind: "report",
    token: { iso: "2025-09-03", start: Array.from(prefix).length },
  });
  const row = {
    date: null,
    suggested: result?.token.iso,
    filename: "2025-08-01.pdf",
  };
  expect(recordDate(row)).toBe("2025-09-03");
  expect(recordDate({ ...row, date: "2025-09-04" })).toBe("2025-09-04");
});
it("uses the exam date when only collection, historical or administrative dates compete", () => {
  for (const label of [
    "Exam date",
    "Examination date",
    "检查时间",
    "检验日期",
    "تاريخ الفحص",
  ]) {
    expect(
      selected(
        "Prior report date: 2020-07-20\nCollection date: 2025-09-01\n" +
          label +
          ": 2025-09-02\nReceived date: 2025-09-03",
      ),
    ).toMatchObject({ kind: "exam", token: { iso: "2025-09-02" } });
  }
  expect(
    selected(
      "| Exam date | Report date |\n| --- | --- |\n| 2025-10-01 | 2025-10-04 |",
    ),
  ).toMatchObject({ kind: "report", token: { iso: "2025-10-04" } });
});
it("accepts a single printed date and leaves conflicting reports or unrelated fields unresolved", () => {
  expect(selected("收样日期：2026-02-20")).toMatchObject({
    kind: "received",
    token: { iso: "2026-02-20" },
  });
  expect(selected("登记日期：2026-02-20")).toBeUndefined();
  expect(selected("日期：2026-02-20")).toMatchObject({
    kind: "source",
    token: { iso: "2026-02-20" },
  });
  expect(
    selected(
      "Report date: 2025-02-03\nReport date: 2025-02-04\nExam date: 2025-02-01",
      "2025-02-04",
    ),
  ).toBeUndefined();
  for (const label of [
    "DOB",
    "出生日期",
    "Previous exam date",
    "Appointment date",
    "Collection date",
  ]) {
    expect(selected(`${label}: 2026-02-20`, "2026-02-20")).toBeUndefined();
  }
});
it("indexes a dated photo exactly once, credits automation and respects corrections and exclusions", async () => {
  const { db, mei, lin, id, run, storage } = await setup();
  await run(async () => reply());
  const patient = { actor: mei, caseId: "mei" };
  expect(await readCaseLabs({ db, ...patient })).toEqual([]);
  await resolveRecord(db, id, { actor: lin, caseId: "mei" });
  await resolveRecord(db, id, { actor: mei, caseId: "another" });
  await resolveRecord(db, id);
  expect((await readRecords(db, mei, "mei")).documents[0]?.status).toBe(
    "review",
  );
  await Promise.all([
    resolveRecord(db, id, patient),
    resolveRecord(db, id, patient),
  ]);
  const { documents, snapshot } = await readRecords(db, mei, "mei");
  expect(documents[0]).toMatchObject({
    status: "accepted",
    revision: 3,
    automatic: 1,
    reviewer: null,
    date: raw.reportDate,
    quote: raw.findings[0],
  });
  expect(snapshot?.manifest?.accepted).toMatchObject([
    { authority: "automatic", details: { automatic: true } },
  ]);
  const guide = await db
    .prepare(
      "SELECT citations,accepted FROM guide_inputs WHERE case_id='mei' AND is_current=1",
    )
    .first<{ citations: string; accepted: string }>();
  expect(
    guideCitations(guide?.citations ?? null, guide?.accepted ?? null),
  ).toMatchObject([{ automatic: true, quote: raw.findings[0] }]);
  expect(await readCaseLabs({ db, ...patient })).toMatchObject([
    {
      origin: "automatic",
      date: null,
      report: raw.reportDate,
      quote: raw.findings[0],
      value: 3,
      unit: "units",
    },
  ]);
  if (!snapshot) throw new Error("Missing automatic snapshot");
  await creditFixture(db, mei, "automatic-guide", "payment");
  const job = await mutate(db, mei, "mei", "guide-auto", {
    kind: "guide",
    snapshot: snapshot.id,
    price: 1,
    version: "simulation-v1",
    language: "en",
  });
  await runGuide(db, job.id, storage);
  expect((await insights(db, mei, "mei")).runs[0]).toMatchObject({
    state: "published",
    citations: [{ automatic: true, quote: raw.findings[0] }],
  });
  await mutate(db, mei, "mei", "correct-auto", {
    kind: "review",
    document: id,
    revision: 3,
    date: raw.reportDate,
    quote: raw.title,
  });
  await resolveRecord(db, id, patient);
  expect((await readRecords(db, mei, "mei")).documents[0]).toMatchObject({
    automatic: 0,
    revision: 4,
    quote: raw.title,
  });
  await mutate(db, mei, "mei", "remove-auto", {
    kind: "withdraw",
    document: id,
    revision: 4,
  });
  await resolveRecord(db, id, patient);
  expect((await readRecords(db, mei, "mei")).documents[0]?.status).toBe(
    "withdrawn",
  );
});
it("automatically selects the printed exam date for a native record without generating a report date", async () => {
  const { db, storage, mei } = await submitted();
  const text = "Date of birth: 1990-01-01\nExam date: 2026-10-14\nSample";
  const { id } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "exam-native",
    new File([text], "exam.txt", { type: "text/plain" }),
  );
  await completeIngestion(db, storage, id);
  await resolveRecord(db, id);
  expect((await readRecords(db, mei, "mei")).documents[0]).toMatchObject({
    date: "2026-10-14",
    automatic: 1,
    quote: text,
    dateKind: "exam",
  });
});
