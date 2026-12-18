// @vitest-environment node
import { expect, it } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { currentEntries, visitBrief } from "~/lib/v2/visit";
import { confirmedManager, fixture } from "./mocks/care-space";

const contact = {
  kind: "contact",
  text: "Home support",
  phone: "+1 (555) 010-1000",
} as const;
async function setup() {
  const f = await fixture();
  const grant = await confirmedManager(f);
  const log = (key: string, input: Parameters<typeof mutate>[4]) =>
    mutate(f.db, f.mei, "mei", key, input);
  const list = async () =>
    currentEntries((await readCase(f.db, f.mei, "mei")).plan);
  const { id } = await log("contact", contact);
  return { ...f, grant, id, log, list };
}
it("keeps exactly one current number through competing corrections and preserves all private history after removal", async () => {
  const { db, log, id, list, mei, lin, grant } = await setup();
  const revise = { ...contact, phone: "+1 555 010 2000", replaces: id };
  const [a, b] = await Promise.allSettled([
    log("left", revise),
    log("right", revise),
  ]);
  const winner = a.status === "fulfilled" ? a : b;
  const loser = a.status === "rejected" ? a : b;
  if (winner.status !== "fulfilled" || loser.status !== "rejected")
    throw new Error("Expected one correction");
  expect(loser.reason).toMatchObject({ status: 409 });
  expect(await log(a === winner ? "left" : "right", revise)).toEqual(
    winner.value,
  );
  expect(await list()).toMatchObject([{ entry: revise }]);
  const remove = {
    ...revise,
    retired: true as const,
    replaces: winner.value.id,
  };
  await expect(
    log("changed", { ...remove, phone: contact.phone }),
  ).rejects.toMatchObject({ status: 409 });
  const gone = await log("remove", remove);
  expect(await list()).toEqual([]);
  await expect(
    log("stale", { ...revise, replaces: gone.id }),
  ).rejects.toMatchObject({ status: 409 });
  expect((await readCase(db, mei, "mei")).plan).toHaveLength(3);
  expect((await readCase(db, lin, "mei")).plan).toEqual([]);
  expect(
    await hintFor(
      db,
      { actor: lin, caseId: "mei", scope: "manage", grant },
      changeFor(remove, gone.id, mei.id),
    ),
  ).toBe("skip");
});
it("rejects cross-case, mismatched, malformed and unauthorized changes", async () => {
  const { db, kai, lin, id, log } = await setup();
  const foreign = await mutate(db, kai, "kai", "contact", contact);
  await expect(
    log("foreign", { ...contact, replaces: foreign.id }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    log("different", { kind: "goal", text: "Wrong", replaces: id }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    log("empty", { ...contact, retired: true }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(log("bad", { ...contact, phone: "1 ()" })).rejects.toMatchObject(
    { status: 400 },
  );
  await expect(
    mutate(db, lin, "mei", "denied", { ...contact, replaces: id }),
  ).rejects.toMatchObject({ status: 403 });
});
it("keeps current goals and private wishes in preparation across display changes and archive reversal", async () => {
  const { db, mei, log } = await setup();
  const a = await log("goal", { kind: "goal", text: "Earlier goal" });
  const b = await log("wishes", { kind: "directive", text: "Earlier wishes" });
  await log("visit", {
    kind: "visit",
    at: new Date(Date.now() + 86400000).toISOString(),
    zone: "UTC",
    text: "Next",
  });
  const revised = {
    kind: "goal" as const,
    text: "Family dinner",
    replaces: a.id,
  };
  await log("change", revised);
  await log("withdraw", {
    kind: "directive",
    text: "Earlier wishes",
    replaces: b.id,
    retired: true,
  });
  const changes = async () =>
    visitBrief((await readCase(db, mei, "mei")).plan, Date.now())?.changes.map(
      (item) => item.text,
    );
  expect(await changes()).toEqual([revised.text]);
  await log("on", { kind: "comfort", enabled: true });
  expect(await changes()).toEqual([revised.text]);
  await log("archive", { kind: "archive", revision: 0, confirmed: true });
  expect((await readCase(db, mei, "mei")).plan).toEqual([]);
  await expect(
    log("hidden", { kind: "directive", text: "Hidden" }),
  ).rejects.toMatchObject({ status: 409 });
  await log("reverse", { kind: "restore", revision: 1, confirmed: true });
  await log("off", { kind: "comfort", enabled: false });
  expect(await changes()).toEqual([revised.text]);
});

it("verifies the original receipt, private revisions, and removal after restoration", async () => {
  const { verifyPreferences } = await import(
    "../scripts/v2/preferences-drill.mjs"
  );
  const { db, log, sqlite, id } = await setup();
  const updated = { ...contact, phone: "+1 555 010 9999", replaces: id };
  const revision = await log("change", updated);
  const closed = await log("retire", {
    ...updated,
    replaces: revision.id,
    retired: true,
  });
  await log("mode", { kind: "comfort", enabled: true });
  expect(await verifyPreferences(db)).toEqual({
    entries: 4,
    changes: 1,
    removals: 1,
  });
  for (const [sql, key] of [
    ["UPDATE plan_entries SET replaces=NULL WHERE id=?", revision.id],
    [
      "UPDATE plan_entries SET entry=json_set(entry,'$.phone','555') WHERE id=?",
      id,
    ],
    ["UPDATE care_events SET kind='goal' WHERE id=?", closed.id],
    ["DELETE FROM plan_entries WHERE id=?", closed.id],
  ] as const) {
    sqlite.run("SAVEPOINT tamper");
    sqlite.run(sql, [key]);
    await expect(verifyPreferences(db)).rejects.toThrow(/preference/i);
    sqlite.run("ROLLBACK TO tamper; RELEASE tamper");
  }
});
