// @vitest-environment node

import { expect, it } from "vitest";
import { verifyCaseView } from "~/lib/v2/attestation.server";
import { mutate, readCase, resolveCaseAccess } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { patientRowSources } from "~/lib/v2/record-timeline";
import {
  acceptUpload,
  completeIngestion,
  downloadOriginal,
  readRecords,
} from "~/lib/v2/records.server";
import { applyCredential } from "~/lib/v2/team.server";
import { fixture } from "./mocks/care-space";

import { submitted } from "./mocks/v2-records";

it("links reviewed dates to immutable sources and clears the snapshot when the final fact is withdrawn", async () => {
  const { db, storage, mei, lin, file, id } = await submitted();
  expect(await acceptUpload(db, storage, mei, "mei", "one", file)).toEqual({
    id,
  });
  await expect(
    downloadOriginal(db, storage, lin, "mei", id),
  ).rejects.toMatchObject({ status: 404 });
  const review = {
    kind: "review",
    document: id,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  } as const;
  await expect(
    mutate(db, mei, "mei", "bad", { ...review, date: "12/11/2026" }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    mutate(db, mei, "mei", "bad2", { ...review, quote: "invented" }),
  ).rejects.toMatchObject({ status: 409 });
  const original = await mutate(db, mei, "mei", "review", review);
  const first = await readRecords(db, mei, "mei");
  expect(first.snapshot?.sources).toEqual([original.id]);
  const second = await mutate(db, mei, "mei", "correct", {
    ...review,
    revision: 2,
    date: "2026-10-01",
  });
  await completeIngestion(db, storage, id);
  await expect(mutate(db, mei, "mei", "late", review)).rejects.toMatchObject({
    status: 409,
  });
  expect((await readRecords(db, mei, "mei")).snapshot?.sources).toEqual([
    second.id,
  ]);
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document: id,
    revision: 3,
  });
  expect((await readRecords(db, mei, "mei")).snapshot?.sources).toEqual([]);
});
it("rejects an unsupported file signature and cross-case uploads before storage", async () => {
  const { db, mei } = await fixture();
  const storage = {
    put: async () => {
      throw new Error("must not store");
    },
  } as unknown as R2Bucket;
  const wrong = new File(["text"], "wrong.pdf", { type: "application/pdf" });
  await expect(
    acceptUpload(db, storage, mei, "mei", "bad", wrong),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    acceptUpload(db, storage, mei, "kai", "bad", wrong),
  ).rejects.toMatchObject({ status: 404 });
});

it("binds the upload path to its own proof before counting attempts across cases", async () => {
  const { db, mei, kai, storage, file } = await submitted();
  const { issueLink, submitLink } = await import("~/lib/v2/upload-link.server");
  const a = await issueLink(db, mei, "mei");
  const b = await issueLink(db, kai, "kai");
  await expect(
    submitLink(db, storage, a.token, file, b.id),
  ).rejects.toMatchObject({ status: 404 });
  await expect(submitLink(db, storage, "", file, a.id)).rejects.toMatchObject({
    status: 404,
  });
  expect(
    await db.prepare("SELECT sum(attempts) n FROM upload_links").first("n"),
  ).toBe(0);
  const wrong = new File(["not an image"], "image.png", { type: "image/png" });
  for (let i = 0; i < 3; i++) {
    await expect(
      submitLink(db, storage, a.token, wrong, a.id),
    ).rejects.toMatchObject({ status: 400 });
  }
  await expect(
    submitLink(db, storage, a.token, file, a.id),
  ).rejects.toMatchObject({ status: 404 });
  const { id } = await submitLink(db, storage, b.token, file, b.id);
  expect(
    await db
      .prepare("SELECT case_id FROM care_documents WHERE id=?")
      .bind(id)
      .first("case_id"),
  ).toBe("kai");
});

it("bounds upload-only links to one file and checks withdrawal again after storage", async () => {
  const { db, mei, lin, storage, file, sqlite } = await submitted();
  const { issueLink, submitLink } = await import("~/lib/v2/upload-link.server");
  await expect(issueLink(db, lin, "mei")).rejects.toMatchObject({
    status: 404,
  });
  const first = await issueLink(db, mei, "mei");
  expect(
    await db.prepare("select digest from upload_links").first("digest"),
  ).not.toBe(first.token);
  const pair = await Promise.allSettled([
    submitLink(db, storage, first.token, file, first.id),
    submitLink(db, storage, first.token, file, first.id),
  ]);
  expect(pair.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  await expect(
    submitLink(db, storage, first.token, file, first.id),
  ).rejects.toMatchObject({ status: 404 });
  const second = await issueLink(db, mei, "mei");
  const race = {
    ...storage,
    put: async (key: string, bytes: Uint8Array) => {
      await storage.put(key, bytes);
      await mutate(db, mei, "mei", "stop", {
        kind: "cancelLink",
        link: second.id,
      });
    },
  } as unknown as R2Bucket;
  await expect(
    submitLink(db, race, second.token, file, second.id),
  ).rejects.toMatchObject({
    status: 404,
  });
  const third = await issueLink(db, mei, "mei");
  sqlite.run("update upload_links set expires=0");
  await expect(
    submitLink(db, storage, third.token, file, third.id),
  ).rejects.toMatchObject({ status: 404 });
  expect((await readRecords(db, mei, "mei")).documents).toHaveLength(2);
});

it("requires verified assignment, an explicit source share and inspection of the same revision before attestation", async () => {
  const { db, mei, nora, reviewer, id, storage } = await submitted();
  const { reviewCredential } = await import("~/lib/v2/team.server");
  const { assignedSources, inspectSource } = await import(
    "~/lib/v2/attestation.server"
  );
  const i = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "physician",
  });
  const grant = await mutate(db, nora, "mei", "accept", {
    kind: "accept",
    invitation: i.id,
  });
  const review = {
    kind: "review",
    document: id,
    date: "2026-11-14",
    revision: 1,
    quote: "Test A: 7 units.",
  } as const;
  const decision = await mutate(db, mei, "mei", "review", review);
  const brief = {
    reviewed: true,
    goal: "Family dinner",
    change: "Two new visits",
    question: "Can we move the appointment?",
  } as const;
  const unapproved = {
    kind: "shareSource",
    credential: "not-approved",
    previous: null,
    brief,
    grant: grant.id,
    decision: decision.id,
  } as const;
  await expect(
    mutate(db, mei, "mei", "share", unapproved),
  ).rejects.toMatchObject({
    status: 409,
  });
  await applyCredential(db, nora, "physician");
  const { id: credential } = await reviewCredential(
    db,
    reviewer,
    nora.id,
    true,
    "physician",
  );
  const share = { ...unapproved, credential };
  expect(await assignedSources(db, nora, "mei")).toEqual([]);
  const { command } = await import("~/lib/v2/commands");
  for (const invalid of [
    { reviewed: true },
    { ...brief, reviewed: false },
    { ...brief, internal: "nursing notes" },
  ])
    expect(command.safeParse({ ...share, brief: invalid }).success).toBe(false);
  const assignment = await mutate(db, mei, "mei", "share", share);
  expect((await assignedSources(db, nora, "mei"))[0]?.brief).toEqual(brief);
  expect(await assignedSources(db, reviewer, "mei")).toEqual([]);
  expect(await assignedSources(db, nora, "kai")).toEqual([]);
  const attest = {
    kind: "attest",
    assignment: assignment.id,
    reviewed: true,
    reply: "Reviewed fixture.",
  } as const;
  await expect(mutate(db, nora, "mei", "attest", attest)).rejects.toMatchObject(
    { status: 409 },
  );
  const source = await inspectSource(db, storage, nora, "mei", assignment.id);
  expect(await source.text()).toContain(review.quote);
  await mutate(db, nora, "mei", "attest", attest);
  const currentReplies = async () => {
    const doc = (await readRecords(db, mei, "mei")).documents[0];
    return doc?.history.find((h) => h.id === doc.decision)?.replies;
  };
  expect(await currentReplies()).toMatchObject([
    { author: nora.id, text: attest.reply },
  ]);
  await mutate(db, mei, "mei", "correction", { ...review, revision: 2 });
  const { hintFor, changeFor } = await import("~/lib/v2/live.server");
  const change = changeFor({ ...review, revision: 2 }, "correction", mei.id);
  expect(
    await hintFor(
      db,
      {
        caseId: "mei",
        actor: nora,
        grant: grant.id,
        scope: "physician",
        credential:
          (await resolveCaseAccess(db, nora, "mei"))?.credential ?? null,
      },
      change,
    ),
  ).toBe("refresh");
  expect(await assignedSources(db, nora, "mei")).toEqual([]);
  await expect(
    inspectSource(db, storage, nora, "mei", assignment.id),
  ).rejects.toMatchObject({ status: 404 });
  expect(await currentReplies()).toEqual([]);
  const next = await mutate(db, mei, "mei", "correction", {
    ...review,
    revision: 2,
  });
  await mutate(db, mei, "mei", "share-next", {
    ...share,
    decision: next.id,
    brief: undefined,
  });
  expect((await assignedSources(db, nora, "mei"))[0]?.brief).toBeNull();
});

it("prints untrusted excerpts literally, including markup and fence-like text", async () => {
  const { literalExcerpt } = await import("@workers/workflows/excerpt");
  const { parseMarkdownToBlocks } = await import(
    "@workers/pdf/utils/markdown-parser"
  );
  const quote = "## Header\n~~~~~\n[a link](https://example.test)\n**sample**";
  expect(parseMarkdownToBlocks(literalExcerpt(quote))).toEqual([
    { type: "code", language: null, text: quote },
  ]);
});

it("rejects an assembled review after reassignment of the same record or dispute", async () => {
  const f = await submitted();
  const { db, id, mei, lin } = f;
  const { confirmedManager } = await import("./mocks/care-space");
  const grant = await confirmedManager(f);
  const assign = async (revision: number) => {
    const input = {
      kind: "assignReview",
      grant,
      document: id,
      revision,
    } as const;
    const event = await mutate(db, mei, "mei", `assign${revision}`, input);
    return changeFor(input, event.id, mei.id);
  };
  const page = async () => ({
    ...(await readCase(db, lin, "mei")),
    assigned: null,
    records: await readRecords(db, lin, "mei"),
  });
  const first = await assign(1);
  const before = await page();
  const socket = { actor: lin, caseId: "mei", ...before.access };
  expect(before.records.documents).toMatchObject([{ id, revision: 1 }]);
  await verifyCaseView(db, lin, "mei", before);
  expect(await hintFor(db, socket, first)).toBe("refresh");
  await mutate(db, mei, "mei", "confirm", {
    kind: "review",
    document: id,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
    revision: 1,
  });
  const second = await assign(2);
  await expect(verifyCaseView(db, lin, "mei", before)).rejects.toMatchObject({
    status: 404,
  });
  expect(await hintFor(db, socket, first)).toBe("skip");
  expect(await hintFor(db, socket, second)).toBe("refresh");
  const after = await page();
  expect(after.records.documents).toMatchObject([{ id, revision: 2 }]);
  await verifyCaseView(db, lin, "mei", after);
  await mutate(db, mei, "mei", "dispute", {
    kind: "dispute",
    document: id,
    revision: 2,
  });
  await expect(verifyCaseView(db, lin, "mei", after)).rejects.toMatchObject({
    status: 404,
  });
  expect(await hintFor(db, socket, second)).toBe("skip");
  expect((await page()).records.documents).toEqual([]);
});

it("limits Manage review to one explicitly assigned revision and preserves attribution", async () => {
  const f = await submitted();
  const { db, id, mei, lin, file, storage } = f;
  const { confirmedManager } = await import("./mocks/care-space");
  const grant = await confirmedManager(f);
  const { assignedWork } = await import("~/lib/v2/work.server");
  expect(await assignedWork(db, lin)).toEqual([]);
  await acceptUpload(db, storage, lin, "mei", "another", file);
  expect(await readRecords(db, lin, "mei")).toMatchObject({
    links: [],
    documents: [],
    snapshot: null,
  });
  const review = {
    kind: "review",
    document: id,
    revision: 1,
    quote: "Test A: 7 units.",
    date: "2026-11-14",
  } as const;
  await expect(mutate(db, lin, "mei", "blind", review)).rejects.toMatchObject({
    status: 404,
  });
  await mutate(db, mei, "mei", "assign", {
    kind: "assignReview",
    grant,
    document: id,
    revision: 1,
  });
  expect(
    (await readRecords(db, lin, "mei")).documents.map((d) => d.id),
  ).toEqual([id]);
  expect(await assignedWork(db, lin)).toMatchObject([
    { action: "review", target: id },
  ]);
  const done = await mutate(db, lin, "mei", "decision", review);
  expect(await mutate(db, lin, "mei", "decision", review)).toEqual(done);
  expect(await assignedWork(db, lin)).toEqual([]);
  expect(
    (await readRecords(db, mei, "mei")).documents.find((d) => d.id === id),
  ).toMatchObject({ reviewer: "lin", helper: 1, decision: done.id });
  await expect(
    downloadOriginal(db, storage, lin, "mei", id),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, lin, "mei", "again", { ...review, revision: 2 }),
  ).rejects.toMatchObject({ status: 404 });
  await mutate(db, mei, "mei", "second", {
    kind: "assignReview",
    grant,
    document: id,
    revision: 2,
  });
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
  await confirmedManager(f, "next");
  expect((await readRecords(db, lin, "mei")).documents).toEqual([]);
});
it("fences a Manage upload across removal and reinvitation during the R2 write", async () => {
  const f = await submitted();
  const { db, mei, lin, file } = f;
  const { confirmedManager } = await import("./mocks/care-space");
  const grant = await confirmedManager(f);
  const storage = {
    ...f.storage,
    put: async (key: string, bytes: Uint8Array) => {
      await f.storage.put(key, bytes);
      await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
      await confirmedManager(f, "again");
    },
  } as unknown as R2Bucket;
  await expect(
    acceptUpload(db, storage, lin, "mei", "upload", file),
  ).rejects.toMatchObject({ status: 404 });
  expect((await readRecords(db, mei, "mei")).documents).toHaveLength(1);
});

it("fences uploads and old jobs during a held deletion, and verifies scoped cleanup on an isolated copy", async () => {
  const f = await submitted();
  const { db, mei, kai, sqlite, file, storage, id } = f;
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const { issueLink, submitLink } = await import("~/lib/v2/upload-link.server");
  const link = await issueLink(db, mei, "mei");
  await mutate(db, mei, "mei", "private-condition", {
    kind: "condition",
    confirmed: true,
    revision: 0,
    selection: { provenance: "personal", label: "Delete sample" },
  });
  await mutate(db, mei, "mei", "private-turn", {
    kind: "saveTurn",
    text: "Private visit note",
    after: null,
    reviewed: true,
    language: "en",
  });
  await expect(requestErasure(db, kai, "mei")).rejects.toMatchObject({
    status: 404,
  });
  const race = {
    ...storage,
    put: async (key: string, bytes: Uint8Array) => {
      await requestErasure(db, mei, "mei");
      await storage.put(key, bytes);
    },
  } as unknown as R2Bucket;
  await expect(
    acceptUpload(db, race, mei, "mei", "late", file),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    submitLink(db, storage, link.token, file, link.id),
  ).rejects.toMatchObject({ status: 404 });
  await expect(readRecords(db, mei, "mei")).rejects.toMatchObject({
    status: 404,
  });
  await storage.put("cases/mei/tmp/abandoned", new Uint8Array([1]));
  await storage.put("cases/kai/private", new Uint8Array([1]));
  expect(await reconcileErasure(db, storage, "mei")).toBe("held");
  expect(await storage.head("cases/mei/tmp/abandoned")).toBeTruthy();
  // Only the disposable SQL.js copy simulates a completed retention review.
  sqlite.run("UPDATE case_erasure SET state='cleared' WHERE case_id='mei'");
  for (let n = 0; n < 5; n++) await reconcileErasure(db, storage, "mei");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await storage.head("cases/kai/private")).toBeTruthy();
  expect(
    await db.prepare("SELECT 1 FROM condition_decisions").first(),
  ).toBeNull();
  expect(
    await db.prepare("SELECT count(*) n FROM companion_turns").first("n"),
  ).toBe(0);
  expect((await storage.list({ prefix: "cases/mei/" })).objects).toEqual([]);
  await completeIngestion(db, storage, id);
  expect(
    await db.prepare("SELECT count(*) n FROM care_documents").first("n"),
  ).toBe(0);
  expect(
    await db
      .prepare(
        "SELECT count(*) n FROM erasure_manifest WHERE removed IS NOT NULL",
      )
      .first("n"),
  ).toBe(4);
  expect(sqlite.exec("PRAGMA foreign_key_check")).toEqual([]);
});

it("keeps source spans, uncertain row dates, and decision history across corrections and dispute", async () => {
  const { db, storage, mei } = await submitted();
  const quote = "2026-10-12 | Sample A | 7.20 | mg/L | uncertain";
  const file = new File(
    ["📎\n" + quote + "\n2026-10-13 | Outside | 20 | mg | reported"],
    "rows.txt",
    {
      type: "text/plain",
    },
  );
  const { id: document } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "dated",
    file,
  );
  await completeIngestion(db, storage, document);
  const input = {
    kind: "review",
    document,
    date: "2026-11-01",
    revision: 1,
    quote,
  } as const;
  const first = await mutate(db, mei, "mei", "start", input);
  await mutate(db, mei, "mei", "correct", {
    ...input,
    date: "2026-11-02",
    revision: 2,
  });
  const state = await readRecords(db, mei, "mei");
  const sources = patientRowSources(state);
  expect(sources).toHaveLength(1);
  expect(sources[0]?.rows).toHaveLength(1);
  expect(sources[0]?.rows[0]?.name).toBe("Sample A");
  expect(sources[0]?.id).toBe(state.documents[0]?.decision);
  expect(sources[0]?.id).not.toBe(first.id);
  expect(patientRowSources({ ...state, delegated: true })).toEqual([]);
  expect(state.snapshot?.manifest).toMatchObject({
    condition: "unknown",
    accepted: [
      {
        document,
        revision: 3,
        authority: "patient",
        date: "2026-11-02",
        details: {
          start: 2,
          end: 2 + quote.length,
          rows: [
            {
              date: "2026-10-12",
              value: "7.20",
              unit: "mg/L",
              uncertain: true,
            },
          ],
        },
      },
    ],
    omissions: [{ status: "review" }],
  });
  expect(state.documents[0]?.history).toMatchObject([
    { date: "2026-11-02" },
    { id: first.id, date: "2026-11-01" },
  ]);
  await mutate(db, mei, "mei", "challenge", {
    kind: "dispute",
    document,
    revision: 3,
  });
  const disputed = await readRecords(db, mei, "mei");
  expect(patientRowSources(disputed)).toEqual([]);
  expect(
    patientRowSources({ ...state, documents: disputed.documents }),
  ).toEqual([]);
  expect(
    patientRowSources({ ...disputed, documents: state.documents }),
  ).toEqual([]);
  expect(disputed.snapshot?.sources).toEqual([]);
  expect(disputed.snapshot?.manifest?.accepted).toEqual([]);
  const back = await mutate(db, mei, "mei", "back", { ...input, revision: 4 });
  expect(back.id).not.toEqual(first.id);
  expect((await readRecords(db, mei, "mei")).snapshot?.sources).toEqual([
    back.id,
  ]);
});

it("records a terminal ingestion outage without overwriting a completed source or letting a delayed retry publish", async () => {
  const { db, mei, id, storage, file } = await submitted();
  const { failIngestion } = await import("~/lib/v2/records.server");
  const source = await acceptUpload(db, storage, mei, "mei", "second", file);
  await failIngestion(db, id);
  await failIngestion(db, source.id);
  await completeIngestion(db, storage, source.id);
  expect((await readRecords(db, mei, "mei")).documents).toMatchObject([
    { id: source.id, status: "failed", extracted: null },
    { id, status: "review" },
  ]);
  expect((await downloadOriginal(db, storage, mei, "mei", source.id)).ok).toBe(
    true,
  );
});

it("presents a qualifying PDF for review without accepting it and excludes an entire ambiguous file", async () => {
  const { pdf } = await import("../scripts/v2/sample-pdf.mjs");
  const { db, mei, storage } = await submitted();
  const quote =
    "Report date 2026-11-09. Hemoglobin 9.8 g/dL. No evidence of malignancy.";
  const page = "BT /F1 10 Tf 40 700 Td (" + quote + ") Tj ET";
  const document = async (key: string, bytes: ArrayBuffer) => {
    const file = new File([bytes], "fixture.pdf", { type: "application/pdf" });
    const { id } = await acceptUpload(db, storage, mei, "mei", key, file);
    await completeIngestion(db, storage, id);
    const records = await readRecords(db, mei, "mei");
    expect(
      await (await downloadOriginal(db, storage, mei, "mei", id)).arrayBuffer(),
    ).toEqual(bytes);
    return records.documents.find((d) => d.id === id);
  };
  const valid = await document("native", pdf([page, page]));
  expect(valid).toMatchObject({
    status: "review",
    suggested: "2026-11-09",
    dates: [{ iso: "2026-11-09" }, { iso: "2026-11-09" }],
    extracted: "Page 1:\n" + quote + "\n\nPage 2:\n" + quote,
    decision: null,
  });
  expect((await readRecords(db, mei, "mei")).snapshot).toBeNull();
  expect(
    await document("drawings", pdf([page, "10 10 20 20 re f"])),
  ).toMatchObject({ status: "original", extracted: null });
  expect(
    await document(
      "badpdf",
      new TextEncoder().encode("%PDF-1.4\ninvalid").buffer,
    ),
  ).toMatchObject({ status: "original", extracted: null });
});

it("verifies private extraction bytes before publishing, reuses the same attempt on a lost D1 write and preserves review history", async () => {
  const { db, storage, mei, file, sqlite } = await submitted();
  const { id } = await acceptUpload(db, storage, mei, "mei", "retry", file);
  const prefix = "cases/mei/documents/" + id + "/";
  const objects = async () =>
    (await storage.list({ prefix })).objects.map((o) => o.key);
  sqlite.run(
    "CREATE TRIGGER interrupt_extract BEFORE UPDATE OF extracted ON care_documents BEGIN SELECT RAISE(ABORT,'simulated interruption'); END",
  );
  await expect(completeIngestion(db, storage, id)).rejects.toThrow();
  expect(await objects()).toHaveLength(1);
  sqlite.run("DROP TRIGGER interrupt_extract");
  await completeIngestion(db, storage, id);
  const stored = await db
    .prepare(
      "SELECT extraction_key,extraction_digest,digest FROM care_documents WHERE id=?",
    )
    .bind(id)
    .first<{
      extraction_key: string;
      extraction_digest: string;
      digest: string;
    }>();
  if (!stored) throw new Error("Missing extraction");
  const { verifiedBytes } = await import("~/lib/v2/records.server");
  const bytes = await verifiedBytes(storage, {
    object_key: stored.extraction_key,
    digest: stored.extraction_digest,
  });
  expect(JSON.parse(new TextDecoder().decode(bytes))).toMatchObject({
    document: id,
    digest: stored.digest,
    text: await file.text(),
    rows: [],
  });
  expect(await objects()).toEqual([
    prefix + stored.digest + "/" + stored.extraction_digest + "/extraction",
  ]);
  await mutate(db, mei, "mei", "accept-again", {
    kind: "review",
    document: id,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  });
  await completeIngestion(db, storage, id);
  expect(await objects()).toHaveLength(1);
  expect(
    await db
      .prepare("SELECT revision FROM care_documents WHERE id=?")
      .bind(id)
      .first("revision"),
  ).toBe(2);
});

it("rejects a corrupt conditional R2 collision and reconciles an accepted put with a lost reply", async () => {
  const { db, storage, mei, file } = await submitted();
  const corrupt = {
    ...storage,
    put: async (key: string) => {
      await storage.put(key, new Uint8Array([1]));
      return null;
    },
  } as unknown as R2Bucket;
  await expect(
    acceptUpload(db, corrupt, mei, "mei", "collision", file),
  ).rejects.toMatchObject({ status: 503 });
  expect((await readRecords(db, mei, "mei")).documents).toHaveLength(1);
  const lost = {
    ...storage,
    put: async (key: string, bytes: Uint8Array) => {
      await storage.put(key, bytes);
      throw new Error("No response");
    },
  } as unknown as R2Bucket;
  await acceptUpload(db, lost, mei, "mei", "lost-put", file);
  expect((await readRecords(db, mei, "mei")).documents).toHaveLength(2);
  expect(
    await db.prepare("SELECT count(*) n FROM case_object_writes").first("n"),
  ).toBe(0);
});

it("pins a patient condition to one accepted excerpt and never revives it after correction", async () => {
  const f = await submitted();
  const { db, mei, kai, lin, id: document, sqlite } = f;
  const { confirmedManager } = await import("./mocks/care-space");
  await confirmedManager(f);
  const review = {
    kind: "review",
    document,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  } as const;
  const { id: source } = await mutate(db, mei, "mei", "accept-source", review);
  const select = {
    kind: "condition",
    revision: 1,
    confirmed: true,
    selection: { provenance: "record", source, label: "Test A" },
  } as const;
  await expect(mutate(db, lin, "mei", "helper", select)).rejects.toMatchObject({
    status: 403,
  });
  await expect(
    mutate(db, kai, "kai", "foreign", { ...select, revision: 0 }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    mutate(db, mei, "mei", "outside", {
      ...select,
      selection: { ...select.selection, label: "Sample report" },
    }),
  ).rejects.toMatchObject({ status: 409 });
  const first = await mutate(db, mei, "mei", "confirm", select);
  expect(await mutate(db, mei, "mei", "confirm", select)).toEqual(first);
  const before = await readRecords(db, mei, "mei");
  expect(before.snapshot).toMatchObject({
    id: first.id,
    revision: 2,
    sources: [source],
    manifest: {
      condition: {
        id: first.id,
        authority: "patient",
        actor: "mei",
        provenance: "record",
        label: "Test A",
        source,
        document,
        sourceRevision: 2,
        recorded: expect.any(Number),
      },
    },
  });
  expect((await readRecords(db, lin, "mei")).conditions).toEqual([]);
  await mutate(db, mei, "mei", "unchanged", { ...select, revision: 2 });
  expect((await readRecords(db, mei, "mei")).snapshot).toEqual(before.snapshot);
  expect(() =>
    sqlite.run("UPDATE condition_decisions SET label='Other'"),
  ).toThrow();
  expect(() => sqlite.run("DELETE FROM condition_decisions")).toThrow();
  const corrected = await mutate(db, mei, "mei", "correct", {
    ...review,
    revision: 2,
    date: "2026-11-12",
  });
  expect((await readRecords(db, mei, "mei")).snapshot).toMatchObject({
    revision: 3,
    manifest: { condition: "unknown" },
  });
  await expect(
    mutate(db, mei, "mei", "stale", { ...select, revision: 3 }),
  ).rejects.toMatchObject({ status: 409 });
  const next = await mutate(db, mei, "mei", "choose-again", {
    ...select,
    revision: 3,
    selection: { ...select.selection, source: corrected.id },
  });
  expect((await readRecords(db, mei, "mei")).conditions).toMatchObject([
    { id: next.id, prior: first.id },
    { id: first.id, prior: null },
  ]);
  await mutate(db, mei, "mei", "exclude", {
    kind: "dispute",
    document,
    revision: 3,
  });
  const latest = await readRecords(db, mei, "mei");
  expect(latest.snapshot).toMatchObject({
    revision: 5,
    sources: [],
    manifest: { condition: "unknown" },
  });
  expect(
    await db
      .prepare(
        "SELECT manifest->>'$.condition.source' AS source FROM patient_snapshots WHERE id=?",
      )
      .bind(first.id)
      .first("source"),
  ).toBe(source);
});

it("keeps personal condition history private, preserves A to B to A and serializes concurrent changes", async () => {
  const { db, mei, lin } = await fixture();
  const a = {
    kind: "condition",
    revision: 0,
    confirmed: true,
    selection: { provenance: "personal", label: "Synthetic A" },
  } as const;
  const first = await mutate(db, mei, "mei", "first", a);
  const b = {
    ...a,
    revision: 1,
    selection: { ...a.selection, label: "Synthetic B" },
  };
  const race = await Promise.allSettled([
    mutate(db, mei, "mei", "change", b),
    mutate(db, mei, "mei", "other", b),
  ]);
  expect(race.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(race.find((r) => r.status === "rejected")?.reason.status).toBe(409);
  const again = await mutate(db, mei, "mei", "again", { ...a, revision: 2 });
  expect(again.id).not.toBe(first.id);
  const state = await readRecords(db, mei, "mei");
  expect(state.snapshot).toMatchObject({
    id: again.id,
    revision: 3,
    sources: [],
    manifest: {
      condition: { provenance: "personal", source: null, label: "Synthetic A" },
    },
  });
  const { readCase } = await import("~/lib/v2/care.server");
  expect(JSON.stringify(await readCase(db, mei, "mei"))).not.toContain(
    "Synthetic A",
  );
  await expect(readRecords(db, lin, "mei")).rejects.toMatchObject({
    status: 404,
  });
  await mutate(db, mei, "mei", "clear", {
    ...a,
    revision: 3,
    selection: { provenance: "unknown" },
  });
  expect((await readRecords(db, mei, "mei")).snapshot).toMatchObject({
    revision: 4,
    sources: [],
    manifest: { condition: "unknown" },
  });
  expect(await mutate(db, mei, "mei", "first", a)).toEqual(first);
  expect((await readRecords(db, mei, "mei")).conditions).toHaveLength(4);
});

it("distinguishes manual dates from a selected source token and keeps each row's calendar", async () => {
  const { db, mei, storage } = await submitted();
  const quote = "民國114年9月16日 | Sample | 7.50 | mg/L | reported";
  const date = "令和7年9月17日";
  const prefix = "📎 " + quote + "\nReport ";
  const file = new File([prefix + date + "\n"], "dated.txt", {
    type: "text/plain",
  });
  const { id: document } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "mixed-calendar",
    file,
  );
  await completeIngestion(db, storage, document);
  const before = (await readRecords(db, mei, "mei")).documents.find(
    (d) => d.id === document,
  );
  const dateStart = Array.from(prefix).length;
  expect(before).toMatchObject({
    suggested: "2025-09-17",
    suggestedStart: dateStart,
    dateKind: "report",
  });
  expect(before?.dates).toMatchObject([
    {
      original: "民國114年9月16日",
      iso: "2025-09-16",
      calendar: "roc",
      start: 2,
    },
    {
      original: date,
      iso: "2025-09-17",
      calendar: "japanese",
      start: dateStart,
    },
  ]);
  const review = {
    kind: "review",
    document,
    revision: 1,
    quote,
    date,
    dateStart,
  } as const;
  await expect(
    mutate(db, mei, "mei", "offset", { ...review, dateStart: dateStart + 1 }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    mutate(db, mei, "mei", "fabricated", { ...review, date: "2025-09-17" }),
  ).rejects.toMatchObject({ status: 409 });
  const receipt = await mutate(db, mei, "mei", "date", review);
  expect(await mutate(db, mei, "mei", "date", review)).toEqual(receipt);
  const state = await readRecords(db, mei, "mei");
  expect(state.snapshot?.manifest?.accepted).toMatchObject([
    {
      date: "2025-09-17",
      details: {
        originalDate: date,
        calendar: "japanese",
        dateStart,
        dateEnd: dateStart + Array.from(date).length,
        rows: [
          {
            calendar: "roc",
            dateText: "民國114年9月16日",
            date: "2025-09-16",
            value: "7.50",
          },
        ],
      },
    },
  ]);
  await mutate(db, mei, "mei", "correct", {
    kind: "review",
    revision: 2,
    document,
    quote,
    date: "2025-09-18",
  });
  const corrected = await readRecords(db, mei, "mei");
  expect(corrected.snapshot?.manifest?.accepted).toMatchObject([
    {
      date: "2025-09-18",
      details: {
        calendar: "gregory",
        dateStart: null,
        dateEnd: null,
        rows: [{ calendar: "roc", date: "2025-09-16" }],
      },
    },
  ]);
  expect(
    corrected.documents.find((d) => d.id === document)?.history,
  ).toMatchObject([{ dateStart: null }, { dateStart, originalDate: date }]);
});

it("never offers ambiguous or unsupported calendar tokens as a review shortcut", async () => {
  const { sourceDates } = await import("~/lib/v2/evidence");
  expect(sourceDates("12/11/2026\nHijri report 2025-01-15")).toEqual([]);
  expect(sourceDates("พ.ศ. 2568-09-16")).toMatchObject([
    { calendar: "buddhist", iso: "2025-09-16", start: 0 },
  ]);
});

it("rejects restored histories with an altered condition label, earlier source or date span", async () => {
  const { verifyEvidence } = await import("../scripts/v2/verify-evidence.mjs");
  const { db, mei, id: document, sqlite } = await submitted();
  const read = async (sql: string) => (await db.prepare(sql).all()).results;
  const { id: source } = await mutate(db, mei, "mei", "initial", {
    kind: "review",
    document,
    revision: 1,
    date: "2026-11-14",
    dateStart: 17,
    quote: "Test A: 7 units.",
  });
  await mutate(db, mei, "mei", "selected", {
    kind: "condition",
    confirmed: true,
    revision: 1,
    selection: { provenance: "record", label: "Test A", source },
  });
  await mutate(db, mei, "mei", "removed", {
    kind: "withdraw",
    document,
    revision: 2,
  });
  await expect(verifyEvidence(read)).resolves.toMatchObject({
    conditions: 1,
    dates: 1,
  });
  // Deliberately damage only the test restore, after the immutable writes.
  sqlite.run("DROP TRIGGER snapshot_fixed; DROP TRIGGER decision_fixed");
  for (const damage of [
    "UPDATE patient_snapshots SET manifest=json_set(manifest,'$.condition.label','Altered') WHERE revision=2",
    "UPDATE patient_snapshots SET manifest=(SELECT manifest FROM patient_snapshots WHERE revision=2) WHERE revision=3",
    "UPDATE record_decisions SET details=json_set(details,'$.dateStart',1) WHERE revision=2",
    "DELETE FROM patient_snapshots WHERE revision=2",
  ]) {
    sqlite.run("SAVEPOINT damage");
    sqlite.run(damage);
    await expect(verifyEvidence(read)).rejects.toThrow(/evidence/i);
    sqlite.run("ROLLBACK TO damage; RELEASE damage");
  }
});

async function treatmentShare() {
  const f = await submitted();
  const { db, mei, nora, reviewer, kai, id } = f;
  const { reviewCredential } = await import("~/lib/v2/team.server");
  async function physician(actor: typeof nora) {
    await applyCredential(db, actor, "physician");
    await reviewCredential(db, reviewer, actor.id, true, "physician");
    const { id: invitation } = await mutate(
      db,
      mei,
      "mei",
      "invite-" + actor.id,
      {
        kind: "invite",
        scope: "physician",
        recipient: actor.id + "@example.test",
      },
    );
    return (
      await mutate(db, actor, "mei", "accept", { kind: "accept", invitation })
    ).id;
  }
  const grant = await physician(nora);
  await physician(kai);
  const review = {
    kind: "review",
    document: id,
    date: "2026-11-14",
    revision: 1,
    quote: "Test A: 7 units.",
  } as const;
  const { id: decision } = await mutate(db, mei, "mei", "review", review);
  const entry = {
    kind: "context",
    phase: "active",
    intent: "Reported intent",
    palliative: true,
    regimen: "Sample regimen",
    cycle: 2,
    date: "2026-12-16",
    text: "Selected context",
  } as const;
  const chosen = await mutate(db, mei, "mei", "selected", entry);
  const share = {
    kind: "shareSource" as const,
    credential: (await resolveCaseAccess(db, nora, "mei"))?.credential ?? "",
    previous: null,
    decision,
    grant,
    brief: { reviewed: true as const, history: [chosen.id] },
  };
  return { ...f, review, share, entry, chosen };
}

it("shares only selected treatment history with the assigned physician for that report revision", async () => {
  const { db, mei, nora, kai, review, share, entry, chosen } =
    await treatmentShare();
  const { readCase } = await import("~/lib/v2/care.server");
  await mutate(db, mei, "mei", "private", { ...entry, text: "Not selected" });
  const prior = await mutate(db, mei, "mei", "first", {
    ...entry,
    date: "2026-11-16",
    text: "Earlier context",
  });
  share.brief.history.push(prior.id);
  const result = await mutate(db, mei, "mei", "share", share);
  expect(
    await mutate(db, mei, "mei", "share", {
      ...share,
      brief: { reviewed: true, history: [prior.id, chosen.id] },
    }),
  ).toEqual(result);
  await mutate(db, mei, "mei", "later", { ...entry, text: "Later context" });
  expect((await readCase(db, nora, "mei")).plan).toMatchObject([
    { id: chosen.id, entry, author: "mei" },
    { id: prior.id },
  ]);
  expect((await readCase(db, kai, "mei")).plan).toEqual([]);
  expect(
    (await readCase(db, mei, "mei")).plan.find((r) => r.id === chosen.id)
      ?.sharedWith,
  ).toBe("nora");
  await mutate(db, mei, "mei", "correct", { ...review, revision: 2 });
  expect((await readCase(db, nora, "mei")).plan).toEqual([]);
  expect(
    (await readCase(db, mei, "mei")).plan.find((r) => r.id === chosen.id)
      ?.sharedWith,
  ).toBeNull();
});

it("rejects a whole brief for a foreign, duplicate or non-treatment item and prevents renewal from inheriting history", async () => {
  const { db, mei, kai, nora, reviewer, share, entry, chosen } =
    await treatmentShare();
  const { readCase } = await import("~/lib/v2/care.server");
  const { assignedSources } = await import("~/lib/v2/attestation.server");
  const { reviewCredential } = await import("~/lib/v2/team.server");
  const foreign = await mutate(db, kai, "kai", "ctx", entry);
  const personal = await mutate(db, mei, "mei", "goal", {
    kind: "goal",
    text: "Private goal",
  });
  for (const id of [foreign.id, personal.id, chosen.id, "unknown"]) {
    await expect(
      mutate(db, mei, "mei", "share", {
        ...share,
        brief: { reviewed: true, goal: "Withheld", history: [chosen.id, id] },
      }),
    ).rejects.toMatchObject({ status: id === chosen.id ? 400 : 409 });
    expect(await assignedSources(db, nora, "mei")).toEqual([]);
  }
  await mutate(db, mei, "mei", "share", share);
  expect((await readCase(db, nora, "mei")).plan).toHaveLength(1);
  await applyCredential(db, nora, "physician");
  await reviewCredential(db, reviewer, nora.id, true, "physician");
  expect((await readCase(db, nora, "mei")).plan).toHaveLength(0);
  expect(await assignedSources(db, nora, "mei")).toEqual([]);
});

it("rejects restored treatment text and brief selections that disagree with the patient's decisions", async () => {
  const { verifySourceShares } = await import(
    "../scripts/v2/verify-source-shares.mjs"
  );
  const { db, mei, share, sqlite } = await treatmentShare();
  const all = async (sql: string) => (await db.prepare(sql).all()).results;
  await mutate(db, mei, "mei", "share", share);
  expect(await verifySourceShares(all)).toEqual({ assignments: 1, entries: 1 });
  sqlite.run(
    "SAVEPOINT original; UPDATE plan_entries SET entry=json_set(entry,'$.text','Modified')",
  );
  await expect(verifySourceShares(all)).rejects.toThrow(/treatment/);
  sqlite.run("ROLLBACK TO original; UPDATE source_assignments SET brief=NULL");
  await expect(verifySourceShares(all)).rejects.toThrow(/assignment/);
});

it("requires an exact occurrence for repeated text and carries its span through date edits and physician review", async () => {
  const { db, sqlite, mei, nora, reviewer, storage } = await submitted();
  const { assignedSources } = await import("~/lib/v2/attestation.server");
  const { reviewCredential } = await import("~/lib/v2/team.server");
  const quote = "2026-07-12 | Sample | 7.20 | mg/L | uncertain";
  const first = "📎 Previous\n";
  const prefix = first + quote + "\r\n🧾 New\n";
  const source = prefix + quote + "\nPrivate margin";
  const position = Array.from(prefix).length;
  const { id: document } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "repeat",
    new File([source], "repeat.txt", { type: "text/plain" }),
  );
  await completeIngestion(db, storage, document);
  const base = {
    kind: "review",
    document,
    revision: 1,
    date: "2026-07-13",
    quote,
  } as const;
  await expect(mutate(db, mei, "mei", "ambiguous", base)).rejects.toMatchObject(
    { status: 409 },
  );
  await expect(
    mutate(db, mei, "mei", "wrong", { ...base, quoteStart: position + 1 }),
  ).rejects.toMatchObject({ status: 409 });
  const review = { ...base, quoteStart: position };
  const saved = await mutate(db, mei, "mei", "accepted", review);
  expect(await mutate(db, mei, "mei", "accepted", review)).toEqual(saved);
  await expect(
    mutate(db, mei, "mei", "accepted", {
      ...review,
      quoteStart: Array.from(first).length,
    }),
  ).rejects.toMatchObject({ status: 409 });
  const correction = await mutate(db, mei, "mei", "correct", {
    ...review,
    date: "2026-07-14",
    revision: 2,
  });
  const records = await readRecords(db, mei, "mei");
  expect(records.documents[0]).toMatchObject({
    quoteStart: position,
    history: [{ quoteStart: position }, { quoteStart: position }],
  });
  expect(records.snapshot?.manifest?.accepted[0]?.details).toMatchObject({
    start: position,
    end: position + quote.length,
    locator: "selected",
    rows: [
      { uncertain: true, date: "2026-07-12", value: "7.20", unit: "mg/L" },
    ],
  });
  const i = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "physician",
  });
  const grant = await mutate(db, nora, "mei", "join", {
    kind: "accept",
    invitation: i.id,
  });
  await applyCredential(db, nora, "physician");
  await reviewCredential(db, reviewer, nora.id, true, "physician");
  await mutate(db, mei, "mei", "share", {
    kind: "shareSource",
    credential: (await resolveCaseAccess(db, nora, "mei"))?.credential ?? "",
    previous: null,
    grant: grant.id,
    decision: correction.id,
  });
  const view = await assignedSources(db, nora, "mei");
  expect(view).toMatchObject([
    {
      quote,
      quoteStart: position,
      rows: [{ date: "2026-07-12", uncertain: true }],
    },
  ]);
  expect(JSON.stringify(view)).not.toContain("Private margin");
  const { verifyReviewLocations } = await import(
    "../scripts/v2/verify-review-locations.mjs"
  );
  expect(await verifyReviewLocations(db)).toMatchObject({ selected: 2 });
  for (const damage of [
    "UPDATE record_decisions SET details=json_set(details,'$.start'," +
      Array.from(first).length +
      ",'$.end'," +
      (Array.from(first).length + quote.length) +
      ")",
    "UPDATE record_decisions SET details=json_set(details,'$.rows[0].value','8.20')",
    "UPDATE patient_snapshots SET manifest=json_set(manifest,'$.accepted[0].details.start',0) WHERE revision=(SELECT max(revision) FROM patient_snapshots)",
    "UPDATE care_events SET digest='altered' WHERE kind='review'",
  ]) {
    sqlite.run(
      "SAVEPOINT clean; DROP TRIGGER decision_fixed; DROP TRIGGER snapshot_fixed; " +
        damage,
    );
    await expect(verifyReviewLocations(db)).rejects.toThrow(/review location/i);
    sqlite.run("ROLLBACK TO clean; RELEASE clean");
  }
  await mutate(db, mei, "mei", "dispute", {
    kind: "dispute",
    document,
    revision: 3,
  });
  expect(await assignedSources(db, nora, "mei")).toEqual([]);
});

it("finds overlapping matches and preserves original line breaks and Unicode offsets", async () => {
  const { excerptMatches } = await import("~/lib/v2/excerpts");
  expect(excerptMatches("🧾ababa", "aba")).toEqual([
    { start: 1, end: 4 },
    { start: 3, end: 6 },
  ]);
  expect(excerptMatches("a\r\nb\na\nb", "a\nb")).toEqual([
    { start: 0, end: 4 },
    { start: 5, end: 8 },
  ]);
  expect(excerptMatches("📎", "")).toEqual([]);
  expect(excerptMatches("a\r\nb", "b")).toEqual([{ start: 3, end: 4 }]);
});
