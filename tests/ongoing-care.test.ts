// @vitest-environment node

import { expect, it } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { chooseDelivery } from "~/lib/v2/delivery.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { applyCredential } from "~/lib/v2/team.server";
import { fixture, nurseAudience } from "./mocks/care-space";

it("binds a duplicate warning to the exact current dose entries and preserves retries across corrections", async () => {
  const { db, mei, kai } = await fixture();
  const dose = {
    kind: "dose",
    text: "Sample",
    quantity: "1.50",
    unit: "mL",
    zone: "America/Los_Angeles",
    at: "2026-11-01T01:15:00-08:00",
    asNeeded: false,
  } as const;
  const log = (
    key: string,
    extra: Partial<typeof dose> & {
      reviewed?: boolean;
      reviewedAgainst?: string[];
      replaces?: string;
    } = {},
  ) => mutate(db, mei, "mei", key, { ...dose, ...extra });
  const first = await log("one");
  await expect(log("alone", { reviewed: true })).rejects.toMatchObject({
    status: 409,
  });
  const foreign = await mutate(db, kai, "kai", "same", dose);
  await expect(
    log("wrong", { reviewed: true, reviewedAgainst: [foreign.id] }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    mutate(db, mei, "mei", "unicode", {
      ...dose,
      text: "ＳＡＭＰＬＥ",
      at: "2026-11-01T09:20:00Z",
      zone: "UTC",
    }),
  ).rejects.toMatchObject({ status: 409 });
  const checked = { reviewed: true, reviewedAgainst: [first.id] };
  const again = await log("separate", checked);
  await expect(log("stale", checked)).rejects.toMatchObject({ status: 409 });
  const replacement = await log("correct", { ...checked, replaces: again.id });
  expect(await log("separate", checked)).toEqual(again);
  await expect(
    log("stale2", { reviewed: true, reviewedAgainst: [first.id, again.id] }),
  ).rejects.toMatchObject({ status: 409 });
  await log("third", {
    reviewed: true,
    reviewedAgainst: [replacement.id, first.id],
  });
  expect((await readCase(db, mei, "mei")).plan).toHaveLength(4);
});

it("preserves reported units, time zone and corrections and warns on concurrent dose logs", async () => {
  const { db, mei } = await fixture();
  const dose = {
    kind: "dose",
    text: "Sample",
    quantity: "1.50",
    unit: "mL",
    zone: "America/Los_Angeles",
    at: "2026-12-17T09:00:00-08:00",
    asNeeded: true,
  } as const;
  const [one, two] = await Promise.allSettled(
    ["a", "b"].map((key) => mutate(db, mei, "mei", key, dose)),
  );
  expect([one, two].filter((r) => r?.status === "fulfilled")).toHaveLength(1);
  const [logged] = (await readCase(db, mei, "mei")).plan;
  expect(logged?.entry).toMatchObject(dose);
  await mutate(db, mei, "mei", "correct", {
    ...dose,
    replaces: logged?.id,
    quantity: "1.25",
  });
  const { plan } = await readCase(db, mei, "mei");
  expect(plan.map((p) => p.entry)).toMatchObject([
    { quantity: "1.25" },
    { quantity: "1.50" },
  ]);
});

it("keeps a caregiver pulse hidden and reschedules visits without overwriting the original", async () => {
  const { db, mei, lin } = await fixture();
  const i = await mutate(db, mei, "mei", "i", {
    kind: "invite",
    scope: "coordinate",
    recipient: "lin@example.test",
  });
  await mutate(db, lin, "mei", "a", { kind: "accept", invitation: i.id });
  const before = await readCase(db, mei, "mei");
  await mutate(db, lin, "mei", "p", { kind: "pulse", text: "I need a rest" });
  expect(await readCase(db, mei, "mei")).toEqual(before);
  const visit = {
    kind: "visit",
    text: "Sample visit",
    zone: "Asia/Taipei",
    at: "2026-12-17T10:00:00+08:00",
  } as const;
  const original = await mutate(db, mei, "mei", "v", visit);
  await mutate(db, mei, "mei", "change", {
    ...visit,
    at: "2026-12-18T10:00:00+08:00",
    replaces: original.id,
  });
  await expect(
    mutate(db, mei, "mei", "stale", { ...visit, replaces: original.id }),
  ).rejects.toMatchObject({ status: 409 });
  expect((await readCase(db, lin, "mei")).plan).toMatchObject([
    { entry: { kind: "pulse" } },
  ]);
});

it("requires confirmed archive, stops new writes, and restores without reactivating old grants", async () => {
  const { db, mei, lin } = await fixture();
  const i = await mutate(db, mei, "mei", "i", {
    kind: "invite",
    scope: "coordinate",
    recipient: "lin@example.test",
  });
  await mutate(db, lin, "mei", "a", { kind: "accept", invitation: i.id });
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  await expect(readCase(db, lin, "mei")).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, mei, "mei", "new", { kind: "goal", text: "Sample" }),
  ).rejects.toMatchObject({ status: 409 });
  await mutate(db, mei, "mei", "restore", {
    kind: "restore",
    confirmed: true,
    revision: 1,
  });
  await expect(readCase(db, lin, "mei")).rejects.toMatchObject({ status: 404 });
  expect((await readCase(db, mei, "mei")).archived).toBe(false);
});

it("keeps in-flight sends separate from human review after an archive", async () => {
  const { db, mei, nora, reviewer } = await fixture();
  const { reviewCredential, dispatchIntent, teamInbox } = await import(
    "~/lib/v2/team.server"
  );
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  await chooseDelivery(db, nora, true);
  const i = await mutate(db, mei, "mei", "n", {
    kind: "invite",
    scope: "nurse",
    recipient: "nora@example.test",
  });
  const { id: team } = await mutate(db, nora, "mei", "a", {
    kind: "accept",
    invitation: i.id,
  });
  const { id } = await mutate(db, mei, "mei", "r", {
    kind: "checkin",
    critical: true,
    text: "fixture",
    ...(await nurseAudience(db, team)),
  });
  await dispatchIntent(db, id, async () => {
    await mutate(db, mei, "mei", "archive", {
      kind: "archive",
      confirmed: true,
      revision: 0,
    });
    return "accepted-before-archive";
  });
  expect(await teamInbox(db, nora)).toEqual([]);
  await mutate(db, mei, "mei", "restore", {
    kind: "restore",
    confirmed: true,
    revision: 1,
  });
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([
    { state: "backup" },
  ]);
});

it("keeps pulse topics, private notes and refreshes with the coordinating author", async () => {
  const { db, mei, lin } = await fixture();
  const invitation = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    scope: "coordinate",
    recipient: "lin@example.test",
  });
  const { id: grant } = await mutate(db, lin, "mei", "accept", {
    kind: "accept",
    invitation: invitation.id,
  });
  const before = await readCase(db, mei, "mei");
  for (const topic of ["sleep", "fatigue", "distress"] as const) {
    const input = { kind: "pulse", topic, text: "A private note" } as const;
    const entry = await mutate(db, lin, "mei", topic, input);
    expect((await readCase(db, lin, "mei")).plan[0]?.entry).toEqual(input);
    expect(
      await hintFor(
        db,
        { actor: mei, grant: null, scope: "patient", caseId: "mei" },
        changeFor(input, entry.id, lin.id),
      ),
    ).toBe("skip");
    expect(await readCase(db, mei, "mei")).toEqual(before);
  }
  await mutate(db, mei, "mei", "down", { kind: "downgrade", grant });
  expect((await readCase(db, lin, "mei")).plan).toEqual([]);
  await expect(
    mutate(db, lin, "mei", "another", {
      kind: "pulse",
      topic: "sleep",
      text: "Private",
    }),
  ).rejects.toMatchObject({ status: 403 });
});

it("shares a separate request with the named patient only, without disclosing the caregiver pulse", async () => {
  const { db, mei, lin, kai } = await fixture();
  for (const actor of [lin, kai]) {
    const i = await mutate(db, mei, "mei", actor.id, {
      kind: "invite",
      scope: "coordinate",
      recipient: actor.id + "@example.test",
    });
    await mutate(db, actor, "mei", "a", { kind: "accept", invitation: i.id });
  }
  await mutate(db, lin, "mei", "p", { kind: "pulse", text: "private body" });
  const before = await readCase(db, kai, "mei");
  const input = {
    kind: "support",
    recipient: "mei",
    text: "Can we change shifts?",
  } as const;
  await expect(
    mutate(db, lin, "mei", "wrong", { ...input, recipient: "kai" }),
  ).rejects.toMatchObject({ status: 409 });
  await mutate(db, lin, "mei", "request", input);
  const view = await readCase(db, mei, "mei");
  expect(view.support).toMatchObject([{ author: "lin", text: input.text }]);
  expect(JSON.stringify(view)).not.toContain("private body");
  expect(await readCase(db, kai, "mei")).toEqual(before);
});

it("prepares the next visit by instant across time zones and replaces a rescheduled draft", async () => {
  const { visitBrief } = await import("~/lib/v2/visit");
  const { db, mei } = await fixture();
  const first = {
    kind: "visit",
    text: "First",
    zone: "Asia/Taipei",
    at: "2026-12-18T09:00:00+08:00",
  } as const;
  const { id } = await mutate(db, mei, "mei", "first", first);
  await mutate(db, mei, "mei", "second", {
    ...first,
    text: "Second",
    at: "2026-12-17T20:00:00-08:00",
    zone: "America/Los_Angeles",
  });
  await mutate(db, mei, "mei", "q", {
    kind: "question",
    text: "Who will call?",
  });
  const now = Date.parse("2026-12-18T00:00:00Z");
  expect(visitBrief((await readCase(db, mei, "mei")).plan, now)).toMatchObject({
    visit: { text: "First" },
    questions: [{ text: "Who will call?" }],
  });
  await mutate(db, mei, "mei", "move", {
    ...first,
    replaces: id,
    at: "2026-12-24T09:00:00+08:00",
  });
  expect(
    visitBrief((await readCase(db, mei, "mei")).plan, now)?.visit.text,
  ).toBe("Second");
  expect(
    visitBrief(
      (await readCase(db, mei, "mei")).plan,
      Date.parse("2027-01-01T00:00:00Z"),
    ),
  ).toBeNull();
});

it("keeps dated treatment context independent of comfort and selects only designated keepsakes in archive", async () => {
  const { db, mei } = await fixture();
  const context = {
    kind: "context",
    phase: "surveillance",
    date: "2026-12-17",
    intent: "reported intent",
    palliative: true,
    text: "Sample history",
  } as const;
  await mutate(db, mei, "mei", "ctx", context);
  await mutate(db, mei, "mei", "pref", { kind: "comfort", enabled: true });
  await mutate(db, mei, "mei", "contact", {
    kind: "contact",
    text: "Sample contact",
    phone: "+1 555 0100",
  });
  await mutate(db, mei, "mei", "private", {
    kind: "checkin",
    text: "Private",
    critical: false,
  });
  await mutate(db, mei, "mei", "memory", {
    kind: "keepsake",
    text: "Dinner together",
    designated: true,
  });
  await expect(
    mutate(db, mei, "mei", "bad", { ...context, date: "2026-02-30" }),
  ).rejects.toMatchObject({ status: 400 });
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  const archived = await readCase(db, mei, "mei");
  expect(archived.plan.map((p) => p.entry.kind)).toEqual(["keepsake"]);
  expect(archived.notes).toEqual([]);
  expect(JSON.stringify(archived)).not.toContain("Sample history");
  await mutate(db, mei, "mei", "reverse", {
    kind: "restore",
    confirmed: true,
    revision: 1,
  });
  expect((await readCase(db, mei, "mei")).plan.at(-1)).toMatchObject({
    author: "mei",
    entry: context,
  });
});

it("pins an opt-in visit reminder to the original instant, consent and visit even across a zone change", async () => {
  const { db, mei, lin } = await fixture();
  const at = new Date(Date.now() + 72 * 3600000).toISOString();
  const visit = { kind: "visit", text: "A", zone: "Asia/Tokyo", at } as const;
  const entry = await mutate(db, mei, "mei", "visit", visit);
  const reminder = {
    kind: "remind",
    visit: entry.id,
    confirmed: true,
  } as const;
  await expect(
    mutate(db, mei, "mei", "schedule", reminder),
  ).rejects.toMatchObject({ status: 409 });
  await chooseDelivery(db, mei, true);
  await expect(
    mutate(db, lin, "mei", "schedule", reminder),
  ).rejects.toMatchObject({ status: 404 });
  const request = await mutate(db, mei, "mei", "schedule", reminder);
  expect(await mutate(db, mei, "mei", "schedule", reminder)).toEqual(request);
  await expect(mutate(db, mei, "mei", "twice", reminder)).rejects.toMatchObject(
    { status: 409 },
  );
  const { deliverVisitReminder } = await import("~/lib/v2/delivery.server");
  await deliverVisitReminder(db, request.id);
  expect((await readCase(db, mei, "mei")).reminders).toMatchObject([
    {
      id: request.id,
      visit: entry.id,
      due: Math.floor(Date.parse(at) / 1000) - 172800,
      state: "pending",
    },
  ]);
  await mutate(db, mei, "mei", "move", {
    ...visit,
    zone: "America/New_York",
    replaces: entry.id,
  });
  await deliverVisitReminder(db, request.id);
  expect((await readCase(db, mei, "mei")).reminders[0]?.state).toBe(
    "suppressed",
  );
  await expect(mutate(db, mei, "mei", "stale", reminder)).rejects.toMatchObject(
    { status: 409 },
  );
});

it("delivers a late booking once, suppresses the rest after withdrawal and never resumes them on restoration", async () => {
  const { db, mei, sqlite } = await fixture();
  await chooseDelivery(db, mei, true);
  async function schedule(key: string) {
    const entry = await mutate(db, mei, "mei", key, {
      kind: "visit",
      text: key,
      zone: "UTC",
      at: new Date(Date.now() + 3600000).toISOString(),
    });
    return (
      await mutate(db, mei, "mei", key + "-request", {
        kind: "remind",
        visit: entry.id,
        confirmed: true,
      })
    ).id;
  }
  const sent = await schedule("sent");
  const { deliverVisitReminder } = await import("~/lib/v2/delivery.server");
  await Promise.all([
    deliverVisitReminder(db, sent),
    deliverVisitReminder(db, sent),
  ]);
  const receipt = await db
    .prepare("SELECT receipt FROM visit_reminders WHERE id=?")
    .bind(sent)
    .first("receipt");
  expect(receipt).toEqual(expect.any(String));
  const cancelled = await schedule("cancel");
  await mutate(db, mei, "mei", "stop", {
    kind: "cancelReminder",
    reminder: cancelled,
    confirmed: true,
  });
  const optout = await schedule("optout");
  await chooseDelivery(db, mei, false);
  await chooseDelivery(db, mei, true);
  const address = await schedule("address");
  sqlite.run("update user set email='changed@example.test' where id='mei'");
  await deliverVisitReminder(db, address);
  await chooseDelivery(db, mei, true);
  const archived = await schedule("archived");
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    revision: 0,
    confirmed: true,
  });
  expect((await readCase(db, mei, "mei")).reminders).toEqual([]);
  await mutate(db, mei, "mei", "restore", {
    kind: "restore",
    revision: 1,
    confirmed: true,
  });
  for (const key of [cancelled, optout, address, archived]) {
    await deliverVisitReminder(db, key);
    expect(
      await db
        .prepare("SELECT state,receipt FROM visit_reminders WHERE id=?")
        .bind(key)
        .first(),
    ).toEqual({ state: "suppressed", receipt: null });
  }
  await deliverVisitReminder(db, sent);
  expect(
    await db
      .prepare("SELECT receipt FROM visit_reminders WHERE id=?")
      .bind(sent)
      .first("receipt"),
  ).toBe(receipt);
});

it("relays a due visit receipt immediately even when the scheduler is idle", async () => {
  const { default: ops } = await import("@workers/ops");
  const { db, mei } = await fixture();
  await chooseDelivery(db, mei, true);
  const visit = await mutate(db, mei, "mei", "visit", {
    kind: "visit",
    text: "Tomorrow",
    zone: "UTC",
    at: new Date(Date.now() + 3600000).toISOString(),
  });
  const reminder = await mutate(db, mei, "mei", "request", {
    kind: "remind",
    visit: visit.id,
    confirmed: true,
  });
  const hints: string[] = [];
  let ack = 0;
  const env = {
    DB: db,
    ENVIRONMENT: "development",
    CARE_SPACE_MODE: "fixture",
    CARE_CASE_ROOM: {
      getByName: () => ({
        fetch: async (_url: string, { body }: { body: string }) => {
          hints.push(body);
          return new Response(null, { status: 204 });
        },
      }),
    },
  } as unknown as Parameters<typeof ops.queue>[1];
  const batch = {
    messages: [
      {
        body: { outboxId: "visit-" + reminder.id },
        ack: () => {
          ack++;
        },
        retry: () => {
          throw new Error("retry");
        },
        attempts: 1,
      },
    ],
  } as unknown as Parameters<typeof ops.queue>[0];
  await ops.queue(batch, env);
  await ops.queue(batch, env);
  expect(ack).toBe(2);
  expect(hints.map((hint) => JSON.parse(hint))).toEqual([
    { kind: "private", actor: mei.id },
  ]);
});

it("rejects relabeled dose events, edited quantities and broken correction links on restore", async () => {
  const { verifyDoseHistory } = await import("../scripts/v2/dose-drill.mjs");
  const { db, mei, sqlite } = await fixture();
  const dose = {
    kind: "dose",
    text: "Sample",
    quantity: "1.50",
    unit: "mL",
    at: "2026-11-01T09:15:00Z",
    zone: "UTC",
    asNeeded: false,
  } as const;
  const first = await mutate(db, mei, "mei", "one", dose);
  const checked = { ...dose, reviewed: true, reviewedAgainst: [first.id] };
  const next = await mutate(db, mei, "mei", "two", checked);
  const correction = await mutate(db, mei, "mei", "three", {
    ...checked,
    quantity: "1.25",
    replaces: next.id,
  });
  expect(await verifyDoseHistory(db)).toEqual({
    reports: 3,
    corrections: 1,
    reviews: 2,
  });
  for (const sql of [
    "UPDATE care_events SET kind='visit' WHERE id=?",
    "UPDATE plan_entries SET replaces=NULL WHERE id=?",
    "UPDATE plan_entries SET entry=json_set(entry,'$.quantity','2') WHERE id=?",
  ]) {
    sqlite.run("SAVEPOINT tamper");
    sqlite.run(sql, [correction.id]);
    await expect(verifyDoseHistory(db)).rejects.toThrow();
    sqlite.run("ROLLBACK TO tamper");
    sqlite.run("RELEASE tamper");
  }
});
