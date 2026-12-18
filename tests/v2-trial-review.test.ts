// @vitest-environment node

import { previewReport } from "@workers/workflows/report-preview";
import { expect, it } from "vitest";
import { withReviewedSources } from "~/lib/v2/report-sources.server";
import { trialFixture } from "../scripts/v2/trial-fixture";
import { reportCase } from "./mocks/v2-reports";

async function ready() {
  const f = await reportCase();
  const a = await f.share("Fixture blue");
  const b = await f.share("Fixture amber");
  await a.attest();
  await b.attest();
  const ids = [a.assignment, b.assignment];
  const sources = await withReviewedSources(
    f.db,
    f.nora,
    "mei",
    ids,
    async (rows) => rows,
  );
  const fixture = trialFixture(sources, b.decision);
  const { trialDigest } = await import("~/lib/v2/trial.server");
  const packet = {
    input: fixture.input,
    digest: await trialDigest(fixture.input, sources),
  };
  const job = {
    family: "trial",
    registry: fixture.registry,
    frame: fixture.frame,
    requested: "ar",
    packet,
  } as const;
  return { ...f, ids, sources, fixture, job, a, b };
}

it("uses v5 deterministic findings, cites each exact assignment and separates proximity from availability", async () => {
  const { sources, job } = await ready();
  const preview = await previewReport(sources, job);
  expect(preview.language).toMatchObject({
    requested: "ar",
    effective: "en",
    reason: "trial-pdf-english-only",
  });
  expect(preview.lines.join("\n")).toMatch(
    /blue[\s\S]+Fixture blue[\s\S]+amber[\s\S]+Fixture amber/,
  );
  expect(preview.lines.join(" ")).toContain("Verified Conflict");
  expect(preview.lines.join(" ")).toMatch(/Example Center.*km/);
  expect(preview.lines.join(" ")).toContain("availability unknown");
  expect(preview.lines.join(" ")).toContain("unknown");
});

it("keeps an immutable package and an actor-scoped, idempotent disposition chain", async () => {
  const { db, storage, nora, mei, kai, job, ids, sqlite } = await ready();
  const { openTrialReview, recordTrialReview, appendDisposition } =
    await import("~/lib/v2/trial-history.server");
  const save = () =>
    recordTrialReview(db, storage, nora, "mei", "review", ids, job);
  const [a, b] = await Promise.all([save(), save()]);
  expect(a).toEqual(b);
  const read = (actor = nora, c = "mei") =>
    openTrialReview(db, storage, actor, c, a);
  const original = await read();
  expect(original.history).toEqual([]);
  expect(original.job.packet.digest).toEqual(job.packet.digest);
  await expect(read(mei)).rejects.toMatchObject({ status: 404 });
  await expect(read(kai)).rejects.toMatchObject({ status: 404 });
  await expect(read(nora, "kai")).rejects.toMatchObject({ status: 404 });
  const decide = (
    key: string,
    prior: string | null,
    code: "discuss" | "defer",
    actor = nora,
  ) =>
    appendDisposition(db, storage, actor, "mei", key, {
      review: a,
      prior,
      code,
      reason: "site-unconfirmed",
    });
  await expect(decide("attempt", null, "defer", mei)).rejects.toMatchObject({
    status: 404,
  });
  const first = await decide("one", null, "discuss");
  expect(await decide("one", null, "discuss")).toBe(first);
  await expect(decide("one", null, "defer")).rejects.toMatchObject({
    status: 409,
  });
  const race = await Promise.allSettled([
    decide("two", first, "defer"),
    decide("three", first, "discuss"),
  ]);
  expect(race.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  await expect(decide("stale", first, "defer")).rejects.toMatchObject({
    status: 409,
  });
  const latest = await read();
  expect(latest.history).toMatchObject([
    { id: first, actor: "nora", prior: null, code: "discuss" },
    { prior: first, actor: "nora" },
  ]);
  expect(latest.job).toEqual(original.job);
  expect(latest.digest).toBe(original.digest);
  expect(() =>
    sqlite.run("UPDATE trial_dispositions SET code='discuss'"),
  ).toThrow();
  expect(() => sqlite.run("DELETE FROM trial_reviews")).toThrow();
  for (const table of ["ai_runs", "ai_artifacts", "credit_ledger"])
    expect(await db.prepare("SELECT count(*) n FROM " + table).first("n")).toBe(
      0,
    );
});

it("withholds a forged assessment, unapproved rule, missing or contradictory evidence and unsafe site claims", async () => {
  const { sources, job } = await ready();
  const { trialDigest } = await import("~/lib/v2/trial.server");
  const invalid = async (change: (input: typeof job.packet.input) => void) => {
    const input = structuredClone(job.packet.input);
    change(input);
    const packet = { input, digest: await trialDigest(input, sources) };
    await expect(previewReport(sources, { ...job, packet })).rejects.toThrow();
  };
  await expect(previewReport([...sources].reverse(), job)).rejects.toThrow();
  await expect(
    previewReport(sources, { ...job, packet: { ...job.packet, digest: "x" } }),
  ).rejects.toThrow();
  for (const edit of [
    { verification: "unverified" },
    { permittedUse: "display-only" },
    { observedAt: "2020-01-01T00:00:00.000Z" },
    { precision: "unknown" },
    { contradiction: "unresolved" },
    { sourceDigest: "sha256:other" },
    { value: "Another value" },
    { provenance: "other" },
  ])
    await invalid((input) =>
      Object.assign(input.snapshot.evidence[1] ?? {}, edit),
    );
  for (const approvedForVerifiedConflict of [false, "false", 1])
    await invalid((input) =>
      Object.assign(
        input.registryVersions[0]?.criteria[1]?.deterministicRule ?? {},
        { approvedForVerifiedConflict },
      ),
    );
  await invalid((input) =>
    Object.assign(input.registryVersions[0]?.sites[0] ?? {}, { distanceKm: 0 }),
  );
  await invalid((input) =>
    Object.assign(input.registryVersions[0] ?? {}, { id: "registry-v2" }),
  );
  await invalid((input) =>
    Object.assign(input.registryVersions[0] ?? {}, {
      payloadDigest: "sha256:" + "0".repeat(64),
    }),
  );
  await invalid((input) =>
    Object.assign(input.policyVersions, { conflict: "unreviewed" }),
  );
  await invalid((input) =>
    Object.assign(input.registryVersions[0]?.sites[0] ?? {}, {
      name: "Unreviewed site",
    }),
  );
  await invalid((input) =>
    Object.assign(
      input.registryVersions[0]?.criteria[1]?.deterministicRule ?? {},
      {
        maximumEvidenceAgeDays: 9999,
      },
    ),
  );
  await invalid((input) => {
    input.modelAssessment = {
      modelVersion: "not-approved",
      outputsByRegistryVersion: {},
    };
  });
  const input = structuredClone(job.packet.input);
  delete input.snapshot.preferences;
  const result = await previewReport(sources, {
    ...job,
    packet: { input, digest: await trialDigest(input, sources) },
  });
  expect(result.lines).toContain("Recruiting site proximity unknown.");
  expect(result.lines.join(" ")).not.toContain("Example Center");
});

it("reads the exact report and disposition in the English discussion PDF, then withholds both after source withdrawal", async () => {
  const { db, storage, nora, mei, job, ids, b } = await ready();
  const { recordTrialReview, appendDisposition } = await import(
    "~/lib/v2/trial-history.server"
  );
  const { trialDiscussion } = await import("@workers/workflows/report-preview");
  const { mutate } = await import("~/lib/v2/care.server");
  const review = await recordTrialReview(
    db,
    storage,
    nora,
    "mei",
    "record",
    ids,
    job,
  );
  const disposition = {
    review,
    prior: null,
    code: "request-evidence",
    reason: "missing-evidence",
  } as const;
  await appendDisposition(db, storage, nora, "mei", "decision", disposition);
  const read = () => trialDiscussion(db, storage, nora, "mei", review);
  const preview = await read();
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await getDocument({ data: preview.pdf, useSystemFonts: true })
    .promise;
  try {
    const text: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      for (const item of content.items) if ("str" in item) text.push(item.str);
    }
    const full = text.join(" ").replace(/\s+/g, " ");
    expect(full).toMatch(
      /Inclusion criterion 1.*Fixture blue.*Exclusion criterion 2.*Fixture amber.*Exclusion criterion 3.*unknown.*Review history.*Request evidence/,
    );
    expect(full).toContain("English fallback");
    expect(full).toContain("availability unknown");
    expect(full).not.toContain(nora.id);
  } finally {
    await pdf.destroy();
  }
  await mutate(db, mei, "mei", "remove", {
    kind: "withdraw",
    document: b.document,
    revision: 2,
  });
  await expect(read()).rejects.toMatchObject({ status: 404 });
  await expect(
    appendDisposition(db, storage, nora, "mei", "decision", disposition),
  ).rejects.toMatchObject({ status: 404 });
});

it("fails closed on changed bytes, expired standing and case erasure including removed derivatives", async () => {
  const { db, sqlite, storage, nora, mei, job, ids } = await ready();
  const { recordTrialReview, openTrialReview, appendDisposition } =
    await import("~/lib/v2/trial-history.server");
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const id = await recordTrialReview(
    db,
    storage,
    nora,
    "mei",
    "record",
    ids,
    job,
  );
  const key = await db
    .prepare("SELECT object_key FROM trial_reviews WHERE id=?")
    .bind(id)
    .first<string>("object_key");
  if (!key) throw new Error("Expected immutable review");
  const first = await appendDisposition(db, storage, nora, "mei", "decision", {
    review: id,
    prior: null,
    code: "discuss",
    reason: "site-unconfirmed",
  });
  await appendDisposition(db, storage, nora, "mei", "second", {
    review: id,
    prior: first,
    code: "defer",
    reason: "missing-evidence",
  });
  const changed = {
    ...storage,
    get: async () => ({
      arrayBuffer: async () => new TextEncoder().encode("{}").buffer,
    }),
  } as unknown as R2Bucket;
  await expect(
    openTrialReview(db, changed, nora, "mei", id),
  ).rejects.toMatchObject({ status: 409 });
  sqlite.run("UPDATE credential_reviews SET expires=0 WHERE subject='nora'");
  await expect(
    openTrialReview(db, storage, nora, "mei", id),
  ).rejects.toMatchObject({ status: 404 });
  await requestErasure(db, mei, "mei");
  expect(await storage.head(key)).toBeTruthy();
  expect(
    await db
      .prepare(
        "SELECT 1 FROM erasure_manifest WHERE case_id='mei' AND object_key=?",
      )
      .bind(key)
      .first(),
  ).toBeTruthy();
  // Even an object absent from the listing must get a removal receipt.
  await storage.delete(key);
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  for (let i = 0; i < 4; i++) await reconcileErasure(db, storage, "mei");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await storage.head(key)).toBeNull();
  for (const table of ["trial_reviews", "trial_dispositions"])
    expect(await db.prepare("SELECT count(*) n FROM " + table).first("n")).toBe(
      0,
    );
});

it("never publishes a review when revocation lands between object write and the D1 commit", async () => {
  const { db, storage, nora, mei, job, ids, grant } = await ready();
  const { recordTrialReview } = await import("~/lib/v2/trial-history.server");
  const { mutate } = await import("~/lib/v2/care.server");
  const late = {
    ...storage,
    put: async (key: string, bytes: Uint8Array, opts: R2PutOptions) => {
      const result = await storage.put(key, bytes, opts);
      await mutate(db, mei, "mei", "end", { kind: "revoke", grant });
      return result;
    },
  } as unknown as R2Bucket;
  await expect(
    recordTrialReview(db, late, nora, "mei", "lost", ids, job),
  ).rejects.toMatchObject({ status: 404 });
  expect(
    await db.prepare("SELECT count(*) n FROM trial_reviews").first("n"),
  ).toBe(0);
  expect(
    await db
      .prepare("SELECT count(*) n FROM care_events WHERE request_key='lost'")
      .first("n"),
  ).toBe(0);
});

it("rechecks the decision chain after PDF rendering and rejects a concurrent review", async () => {
  const { db, storage, nora, job, ids } = await ready();
  const { trialDiscussion } = await import("@workers/workflows/report-preview");
  const { recordTrialReview, appendDisposition } = await import(
    "~/lib/v2/trial-history.server"
  );
  const review = await recordTrialReview(
    db,
    storage,
    nora,
    "mei",
    "save",
    ids,
    job,
  );
  let reads = 0;
  const late = {
    ...storage,
    get: async (key: string) => {
      if (++reads === 2)
        await appendDisposition(db, storage, nora, "mei", "decision", {
          review,
          prior: null,
          code: "defer",
          reason: "review-needed",
        });
      return storage.get(key);
    },
  } as unknown as R2Bucket;
  await expect(
    trialDiscussion(db, late, nora, "mei", review),
  ).rejects.toMatchObject({ status: 409 });
  expect(
    (await trialDiscussion(db, storage, nora, "mei", review)).lines.join(" "),
  ).toContain("Defer");
});

it("withholds the original trial review after one assignment stops, including after fresh inspection", async () => {
  const { db, storage, mei, nora, grant, job, ids, a, b } = await ready();
  const { mutate, resolveCaseAccess } = await import("~/lib/v2/care.server");
  const { openTrialReview, recordTrialReview } = await import(
    "~/lib/v2/trial-history.server"
  );
  const { inspectSource } = await import("~/lib/v2/attestation.server");
  const review = await recordTrialReview(
    db,
    storage,
    nora,
    "mei",
    "review",
    ids,
    job,
  );
  const read = () => openTrialReview(db, storage, nora, "mei", review);
  await mutate(db, mei, "mei", "stop", {
    kind: "stopSource",
    assignment: a.assignment,
    confirmed: true,
  });
  await expect(read()).rejects.toMatchObject({ status: 404 });
  const { id } = await mutate(db, mei, "mei", "new", {
    kind: "shareSource",
    grant,
    credential: (await resolveCaseAccess(db, nora, "mei"))?.credential ?? "",
    previous: a.assignment,
    decision: a.decision,
  });
  await inspectSource(db, storage, nora, "mei", id);
  await mutate(db, nora, "mei", "again", {
    kind: "attest",
    assignment: id,
    reviewed: true,
    reply: "New review",
  });
  expect(
    await withReviewedSources(
      db,
      nora,
      "mei",
      [id, b.assignment],
      async (rows) => rows.length,
    ),
  ).toBe(2);
  await expect(read()).rejects.toMatchObject({ status: 404 });
});
