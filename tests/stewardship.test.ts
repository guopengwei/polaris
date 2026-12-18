// @vitest-environment node
import { expect, it } from "vitest";
import { mutate, readCase, resolveCaseAccess } from "~/lib/v2/care.server";
import { hintFor } from "~/lib/v2/live.server";
import { fixture } from "./mocks/care-space";

async function drill() {
  const f = await fixture();
  const { db, mei, lin, kai, sqlite } = f;
  const registrar = { id: "registrar", session: "registrar" };
  sqlite.run(
    "insert into user(id,email,name,emailVerified,createdAt,updatedAt) values('registrar','registrar@example.test','Registrar',1,0,0)",
  );
  sqlite.run(
    "insert into session(id,userId,token,expiresAt,createdAt,updatedAt) values('registrar','registrar','registrar',unixepoch()+3600,0,0)",
  );
  async function add(
    person: typeof lin,
    key = person.id,
    scope: "view" | "manage" = "view",
  ) {
    const invite = await mutate(db, mei, "mei", key, {
      kind: "invite",
      scope,
      recipient: person.id + "@example.test",
    });
    return (
      await mutate(db, person, "mei", key, {
        kind: "accept",
        invitation: invite.id,
      })
    ).id;
  }
  const nominate = async (
    grant: string,
    previous: string | null = null,
    key = "request-" + grant,
  ) =>
    (
      await mutate(db, mei, "mei", key, {
        kind: "nominate",
        grant,
        previous,
        confirmed: true,
      })
    ).id;
  const approve = (
    term: string,
    actor = registrar,
    reference = "LOCAL-" + term,
  ) =>
    mutate(db, actor, "mei", "approve-" + term, {
      kind: "verifyProxy",
      term,
      reference,
      confirmed: true,
    });
  const visit = (term: string) => ({
    kind: "proxyVisit" as const,
    term,
    at: "2027-04-02T17:00:00Z",
    zone: "America/Los_Angeles",
    confirmed: true as const,
  });
  return {
    ...f,
    registrar,
    add,
    nominate,
    approve,
    visit,
    first: await add(lin),
    second: await add(kai),
  };
}
it("separates nomination, proof review and time-only proxy entry, preserving attribution and patient control", async () => {
  const {
    db,
    mei,
    lin,
    kai,
    reviewer,
    registrar,
    first,
    nominate,
    approve,
    visit,
  } = await drill();
  const term = await nominate(first);
  expect((await readCase(db, mei, "mei")).stewardship.pending?.id).toBe(term);
  expect((await readCase(db, kai, "mei")).stewardship.pending).toBeNull();
  await expect(
    mutate(db, lin, "mei", "visit", visit(term)),
  ).rejects.toMatchObject({ status: 403 });
  for (const actor of [mei, lin, reviewer])
    await expect(approve(term, actor)).rejects.toMatchObject({ status: 403 });
  await expect(approve(term, registrar, "LOCAL-fake")).rejects.toMatchObject({
    status: 409,
  });
  await approve(term);
  expect(await resolveCaseAccess(db, registrar, "mei")).toBeNull();
  expect(await resolveCaseAccess(db, lin, "mei")).toMatchObject({
    scope: "steward",
    billingOwner: "lin",
    term,
    capabilities: {
      "visit.record": true,
      "observation.write": false,
      "document.write": false,
    },
  });
  await mutate(db, mei, "mei", "private", { kind: "goal", text: "private" });
  const saved = await mutate(db, lin, "mei", "visit", visit(term));
  expect(await mutate(db, lin, "mei", "visit", visit(term))).toEqual(saved);
  expect((await readCase(db, lin, "mei")).plan).toEqual([]);
  expect((await readCase(db, mei, "mei")).plan[0]).toMatchObject({
    id: saved.id,
    author: "lin",
    entry: { kind: "visit", zone: "America/Los_Angeles" },
  });
  await mutate(db, mei, "mei", "move", {
    kind: "visit",
    text: "New visit",
    zone: "UTC",
    at: "2027-04-04T15:00:00Z",
    replaces: saved.id,
  });
  for (const input of [
    { kind: "archive", confirmed: true, revision: 0 },
    { kind: "update", text: "message", recipients: [first] },
    {
      kind: "guide",
      snapshot: "private",
      price: 1,
      version: "simulation-v1",
      language: "en",
    },
    { kind: "comfort", enabled: true },
  ] as const) {
    await expect(
      mutate(
        db,
        lin,
        "mei",
        "denied",
        structuredClone(input) as Parameters<typeof mutate>[4],
      ),
    ).rejects.toMatchObject({ status: 403 });
  }
});
it("transfers only from the confirmed predecessor and fences stale writes, retries and live sessions", async () => {
  const { db, mei, lin, kai, first, second, nominate, approve, visit } =
    await drill();
  const one = await nominate(first);
  await approve(one);
  const ref = {
    actor: lin,
    caseId: "mei",
    grant: first,
    scope: "steward" as const,
    term: one,
  };
  await mutate(db, lin, "mei", "old", visit(one));
  await expect(nominate(second)).rejects.toMatchObject({ status: 409 });
  const two = await nominate(second, one);
  expect(await hintFor(db, ref, null)).toBe("skip");
  await expect(mutate(db, kai, "mei", "try", visit(two))).rejects.toMatchObject(
    { status: 403 },
  );
  const verified = await approve(two);
  expect(await approve(two)).toEqual(verified);
  expect(await hintFor(db, ref, null)).toBe("close");
  for (const key of ["old", "late"])
    await expect(mutate(db, lin, "mei", key, visit(one))).rejects.toMatchObject(
      { status: 403 },
    );
  await mutate(db, kai, "mei", "new", visit(two));
  expect(
    (
      await db
        .prepare(
          "SELECT e.actor,v.term FROM proxy_visits v JOIN care_events e ON e.id=v.id WHERE e.kind='proxyVisit' ORDER BY e.rowid",
        )
        .all()
    ).results,
  ).toEqual([
    { actor: "lin", term: one },
    { actor: "kai", term: two },
  ]);
  await mutate(db, mei, "mei", "end", {
    kind: "endProxy",
    term: two,
    confirmed: true,
  });
  expect((await resolveCaseAccess(db, lin, "mei"))?.scope).toBe("view");
  expect((await resolveCaseAccess(db, kai, "mei"))?.scope).toBe("view");
});
it("expires the document and rejects delayed verification after revocation, archive, expiry or a fresh invitation", async () => {
  const { db, sqlite, mei, lin, first, second, nominate, approve, visit, add } =
    await drill();
  const one = await nominate(first);
  await approve(one);
  sqlite.run("update proxy_terms set expires=0");
  await expect(
    mutate(db, lin, "mei", "expired", visit(one)),
  ).rejects.toMatchObject({ status: 403 });
  const two = await nominate(first, null, "renew");
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: first });
  await expect(approve(two)).rejects.toMatchObject({ status: 409 });
  const pending = await add(lin, "new", "manage");
  await expect(nominate(pending)).rejects.toMatchObject({ status: 409 });
  const three = await nominate(second);
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  await mutate(db, mei, "mei", "restore", {
    kind: "restore",
    confirmed: true,
    revision: 1,
  });
  await expect(approve(three)).rejects.toMatchObject({ status: 409 });
  expect(await resolveCaseAccess(db, lin, "mei")).toBeNull();
});

it("discards cancelled and expired transfers even on delayed registrar retries", async () => {
  const { db, sqlite, mei, lin, nominate, first, second, approve } =
    await drill();
  const { authorityInbox } = await import("~/lib/v2/stewardship.server");
  const term = await nominate(first);
  await approve(term);
  const pending = await nominate(second, term);
  expect(await authorityInbox(db, lin)).toEqual([]);
  expect(await authorityInbox(db, { id: "registrar", session: "lin" })).toEqual(
    [],
  );
  await mutate(db, mei, "mei", "stop", {
    kind: "endProxy",
    term: pending,
    confirmed: true,
  });
  await expect(approve(pending)).rejects.toMatchObject({ status: 409 });
  const late = await nominate(second, term, "again");
  sqlite.run("update proxy_terms set expires=0 where id=?", [late]);
  await expect(approve(late)).rejects.toMatchObject({ status: 409 });
  expect((await resolveCaseAccess(db, lin, "mei"))?.term).toBe(term);
});

it("cannot revive old stewardship by re-verifying a replaced identity", async () => {
  const { db, sqlite, lin, kai, nominate, first, second, approve } =
    await drill();
  const term = await nominate(first);
  await approve(term);
  sqlite.run("update user set emailVerified=0 where id='lin'");
  const next = await nominate(second);
  await approve(next);
  sqlite.run("update user set emailVerified=1 where id='lin'");
  expect((await resolveCaseAccess(db, kai, "mei"))?.term).toBe(next);
  expect((await resolveCaseAccess(db, lin, "mei"))?.term).toBeNull();
});

it("limits each living keepsake to the named grant until stopped or archived, with no implicit re-sharing", async () => {
  const { db, mei, lin, kai, first, second, add } = await drill();
  const memory = await mutate(db, mei, "mei", "memory", {
    kind: "keepsake",
    text: "Shared sunrise",
    designated: true,
  });
  const privateGoal = await mutate(db, mei, "mei", "goal", {
    kind: "goal",
    text: "Private orchard",
  });
  const share = {
    kind: "shareMemory",
    entry: memory.id,
    grant: first,
    confirmed: true,
  } as const;
  await expect(
    mutate(db, mei, "mei", "wrong", { ...share, entry: privateGoal.id }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(mutate(db, lin, "mei", "share", share)).rejects.toMatchObject({
    status: 403,
  });
  const receipt = await mutate(db, mei, "mei", "share", share);
  expect(await mutate(db, mei, "mei", "share", share)).toEqual(receipt);
  const view = await readCase(db, lin, "mei");
  expect(view.memories).toHaveLength(1);
  expect(view.memories[0]?.text).toBe("Shared sunrise");
  expect(JSON.stringify(view)).not.toContain("Private orchard");
  expect((await readCase(db, kai, "mei")).memories).toEqual([]);
  const stop = {
    kind: "stopMemory",
    share: receipt.id,
    grant: first,
    confirmed: true,
  } as const;
  await expect(
    mutate(db, mei, "mei", "wronggrant", { ...stop, grant: second }),
  ).rejects.toMatchObject({ status: 409 });
  await mutate(db, mei, "mei", "stop", stop);
  expect((await readCase(db, lin, "mei")).memories).toEqual([]);
  await mutate(db, mei, "mei", "again", share);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: first });
  await add(lin, "fresh");
  expect((await readCase(db, lin, "mei")).memories).toEqual([]);
  await mutate(db, mei, "mei", "share2", { ...share, grant: second });
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  await expect(readCase(db, kai, "mei")).rejects.toMatchObject({ status: 404 });
  const archive = await readCase(db, mei, "mei");
  expect(archive.memories).toEqual([]);
  expect(archive.plan.map((row) => row.id)).toEqual([memory.id]);
});

it("retains patient control while a keepsake reader cannot verify their address", async () => {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { MemoryReaders } = await import("~/v2/keepsakes");
  const { Language } = await import("~/v2/language");
  const { db, sqlite, mei, lin, kai, first, second } = await drill();
  const { id: entry } = await mutate(db, mei, "mei", "entry", {
    kind: "keepsake",
    text: "Garden",
    designated: true,
  });
  const share = {
    kind: "shareMemory",
    entry,
    grant: first,
    confirmed: true,
  } as const;
  const receipt = await mutate(db, mei, "mei", "share", share);
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id IN ('lin','kai')");
  const data = await readCase(db, mei, "mei");
  expect(data.memories).toMatchObject([
    { id: receipt.id, grant: first, active: 0 },
  ]);
  for (const [lang, status, stop] of [
    ["en", "Sharing paused", "Stop sharing with"],
    ["zh", "共享已暂停", "停止共享给"],
    ["ar", "المشاركة متوقفة مؤقتًا", "إيقاف المشاركة مع"],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(
        Language.Provider,
        { value: lang },
        createElement(MemoryReaders, {
          data,
          busy: false,
          save: async () => false,
          entry,
        }),
      ),
    );
    expect(html).toContain(status);
    expect(html).toContain(stop);
    expect(html).toContain("lin");
    expect(html).not.toContain("kai");
    expect(html).not.toContain("mei · lin");
  }
  await expect(readCase(db, lin, "mei")).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, mei, "mei", "other", { ...share, grant: second }),
  ).rejects.toMatchObject({ status: 409 });
  const stop = {
    kind: "stopMemory",
    grant: first,
    share: receipt.id,
    confirmed: true,
  } as const;
  const stopped = await mutate(db, mei, "mei", "stop", stop);
  expect(await mutate(db, mei, "mei", "stop", stop)).toEqual(stopped);
  sqlite.run("UPDATE user SET emailVerified=1 WHERE id IN ('lin','kai')");
  for (const actor of [lin, kai, mei])
    expect((await readCase(db, actor, "mei")).memories).toEqual([]);
});

it("rejects a page loaded before a keepsake was withdrawn, even after fresh sharing to the same grant", async () => {
  const { verifyCaseView } = await import("~/lib/v2/attestation.server");
  const { db, mei, lin, kai, first, second } = await drill();
  const { id: entry } = await mutate(db, mei, "mei", "entry", {
    kind: "keepsake",
    text: "Garden",
    designated: true,
  });
  const share = {
    kind: "shareMemory",
    entry,
    grant: first,
    confirmed: true,
  } as const;
  const { id } = await mutate(db, mei, "mei", "first", share);
  await mutate(db, mei, "mei", "other", { ...share, grant: second });
  const page = async (actor: typeof lin) => ({
    ...(await readCase(db, actor, "mei")),
    assigned: null,
  });
  const old = await page(lin);
  const independent = await page(kai);
  await verifyCaseView(db, lin, "mei", old);
  await mutate(db, mei, "mei", "stop", {
    kind: "stopMemory",
    grant: first,
    share: id,
    confirmed: true,
  });
  await expect(verifyCaseView(db, lin, "mei", old)).rejects.toMatchObject({
    status: 404,
  });
  await verifyCaseView(db, kai, "mei", independent);
  await mutate(db, mei, "mei", "again", share);
  await expect(verifyCaseView(db, lin, "mei", old)).rejects.toMatchObject({
    status: 404,
  });
  await verifyCaseView(db, lin, "mei", await page(lin));
});

it("suppresses delayed keepsake hints and detects altered sharing receipts on restore", async () => {
  const { changeFor } = await import("~/lib/v2/live.server");
  const { verifyKeepsakes } = await import("../scripts/v2/verify-circle.mjs");
  const { db, sqlite, mei, lin, kai, first, second } = await drill();
  const { id: entry } = await mutate(db, mei, "mei", "entry", {
    kind: "keepsake",
    text: "Garden",
    designated: true,
  });
  const share = {
    kind: "shareMemory",
    entry,
    grant: first,
    confirmed: true,
  } as const;
  const { id } = await mutate(db, mei, "mei", "first", share);
  const notify = changeFor(share, id, mei.id);
  const reader = {
    caseId: "mei",
    actor: lin,
    grant: first,
    scope: "view",
  } as const;
  const other = { ...reader, actor: kai, grant: second };
  expect(await hintFor(db, reader, notify)).toBe("refresh");
  expect(await hintFor(db, other, notify)).toBe("skip");
  const stop = {
    kind: "stopMemory",
    share: id,
    grant: first,
    confirmed: true,
  } as const;
  const ended = await mutate(db, mei, "mei", "stop", stop);
  const remove = changeFor(stop, ended.id, mei.id);
  expect(await hintFor(db, reader, remove)).toBe("refresh");
  expect(await hintFor(db, other, remove)).toBe("skip");
  expect(await hintFor(db, reader, notify)).toBe("skip");
  const fresh = await mutate(db, mei, "mei", "again", share);
  expect(await hintFor(db, reader, notify)).toBe("skip");
  expect(await hintFor(db, reader, changeFor(share, fresh.id, mei.id))).toBe(
    "refresh",
  );
  const verify = () =>
    verifyKeepsakes(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  const counts = { entries: 1, shares: 2, stops: 1 };
  expect(await verify()).toEqual(counts);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: first });
  expect(await verify()).toEqual(counts);
  sqlite.run("SAVEPOINT original");
  for (const sql of [
    "UPDATE plan_entries SET entry=json_set(entry,'$.text','different')",
    "UPDATE plan_entries SET entry=json_set(entry,'$.recipient','kai')",
    "UPDATE care_events SET actor='kai' WHERE kind='keepsake'",
    "UPDATE care_events SET digest='wrong' WHERE kind='stopMemory'",
    "UPDATE care_events SET digest='wrong' WHERE kind='shareMemory'",
    "UPDATE keepsake_audience SET grant_id=(SELECT id FROM care_grants WHERE member='kai') WHERE stopped IS NOT NULL",
    "DELETE FROM keepsake_audience WHERE stopped IS NOT NULL",
    "UPDATE keepsake_audience SET stopped=(SELECT id FROM care_events WHERE kind='stopMemory') WHERE stopped IS NULL",
  ]) {
    sqlite.run(sql);
    await expect(verify(), sql).rejects.toThrow(/keepsake/i);
    sqlite.run("ROLLBACK TO original");
  }
});
