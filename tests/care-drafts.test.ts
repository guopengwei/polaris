// @vitest-environment node
import { expect, it, vi } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { draftReply, localDictation } from "~/lib/v2/drafts";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { readThread } from "~/lib/v2/thread.server";
import { confirmedManager, fixture } from "./mocks/care-space";

it("requires secure on-device recognition for the exact language and never tries a remote fallback", async () => {
  const available = vi.fn(async () => "available");
  const start = vi.fn();
  class Local {
    processLocally = false;
    static available = available;
    start = start;
  }
  const fallback = vi.fn();
  const browser = {
    isSecureContext: false,
    SpeechRecognition: Local as unknown,
    webkitSpeechRecognition: fallback,
  };
  vi.stubGlobal("window", browser);
  try {
    await expect(localDictation("en")).rejects.toThrow("Unavailable");
    expect(available).not.toHaveBeenCalled();
    browser.isSecureContext = true;
    available.mockResolvedValueOnce("downloadable");
    await expect(localDictation("zh")).rejects.toThrow("Unavailable");
    expect(available).toHaveBeenCalledWith({
      langs: ["zh-CN"],
      processLocally: true,
    });
    browser.SpeechRecognition = class {
      static available = available;
      start = start;
    };
    await expect(localDictation("en")).rejects.toThrow("Unavailable");
    browser.SpeechRecognition = class {
      static available = available;
      get processLocally() {
        return false;
      }
      set processLocally(_value: boolean) {}
    };
    await expect(localDictation("ar")).rejects.toThrow("Unavailable");
    browser.SpeechRecognition = Local;
    const engine = await localDictation("ar");
    expect(engine).toMatchObject({ processLocally: true, lang: "ar-SA" });
    expect(start).not.toHaveBeenCalled();
    expect(fallback).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("checks urgency before visit recall and saves consent without changing the plan", async () => {
  const { db, mei, lin } = await fixture();
  const before = await readCase(db, mei, "mei");
  expect(draftReply("I cannot breathe", "en")).toMatchObject({ urgent: true });
  expect(draftReply("Can we move the visit?", "en")).toMatchObject({
    urgent: false,
  });
  const consent = {
    kind: "dictation",
    consent: true,
    policy: "device-only-v1",
  } as const;
  await expect(mutate(db, lin, "mei", "voice", consent)).rejects.toMatchObject({
    status: 404,
  });
  await mutate(db, mei, "mei", "voice", consent);
  expect(await readCase(db, mei, "mei")).toEqual(before);
  expect(
    await db
      .prepare("select count(*) n from care_events where kind='dictation'")
      .first("n"),
  ).toBe(1);
});

it("requires an unchanged reviewed transcript and a still-active audience for a separate share", async () => {
  const { reviewedUpdate } = await import("~/lib/v2/drafts");
  const recipient = { id: "grant", name: "Lin" };
  const draft = {
    text: "Call at 3 pm",
    recipients: [recipient],
    reviewed: true,
    confirmed: true,
  };
  expect(reviewedUpdate(draft, draft.text, [recipient])).toEqual({
    kind: "shareDraft",
    reviewed: true,
    confirmed: true,
    text: draft.text,
    recipients: ["grant"],
  });
  expect(reviewedUpdate(draft, "Call at 5 pm", [recipient])).toBeNull();
  expect(
    reviewedUpdate(draft, draft.text, [{ ...recipient, id: "replacement" }]),
  ).toBeNull();
  expect(
    reviewedUpdate({ ...draft, confirmed: false }, draft.text, [recipient]),
  ).toBeNull();
  expect(
    reviewedUpdate({ ...draft, text: "I cannot breathe" }, "I cannot breathe", [
      recipient,
    ]),
  ).toBeNull();
});

const turn = {
  kind: "saveTurn",
  after: null,
  reviewed: true,
  text: "Move the visit?",
  language: "en",
} as const;
it("saves only reviewed private exchanges, rejects urgent and injected responses, and hides saves from other grants", async () => {
  const f = await fixture();
  const { db, mei, lin, kai } = f;
  const grant = await confirmedManager(f);
  const other = await readCase(db, lin, "mei");
  const before = await readCase(db, mei, "mei");
  for (const actor of [lin, kai]) {
    await expect(readThread(db, actor, "mei")).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      mutate(db, actor, "mei", "private", turn),
    ).rejects.toMatchObject({ status: actor === lin ? 403 : 404 });
  }
  for (const change of [
    { text: "I cannot breathe" },
    { reviewed: false },
    { reply: "Untrusted" },
    { recipients: [grant] },
  ])
    await expect(
      mutate(db, mei, "mei", "bad", { ...turn, ...change } as typeof turn),
    ).rejects.toMatchObject({ status: 400 });
  const first = await mutate(db, mei, "mei", "save", turn);
  expect(await mutate(db, mei, "mei", "save", turn)).toEqual(first);
  const state = await readThread(db, mei, "mei");
  expect(state.head).toBe(first.id);
  expect(state.turns).toMatchObject([
    {
      id: first.id,
      text: turn.text,
      reply: draftReply(turn.text, "en").text,
      language: "en",
    },
  ]);
  expect(await readCase(db, mei, "mei")).toEqual(before);
  expect(await readCase(db, lin, "mei")).toEqual(other);
  expect(
    await hintFor(
      db,
      { actor: lin, grant, caseId: "mei", scope: "manage" },
      changeFor(turn, first.id, mei.id),
    ),
  ).toBe("skip");
  for (const table of [
    "patient_snapshots",
    "circle_updates",
    "plan_entries",
    "notification_intents",
    "ai_runs",
    "symptom_checkins",
  ])
    expect(await db.prepare("SELECT count(*) n FROM " + table).first("n")).toBe(
      0,
    );
});

it("guards appends and clearing across stale tabs, replay and archive", async () => {
  const { db, mei } = await fixture();
  const first = await mutate(db, mei, "mei", "one", turn);
  const clear = {
    kind: "clearThread",
    confirmed: true,
    after: first.id,
  } as const;
  const next = {
    ...turn,
    after: first.id,
    language: "zh",
    text: "复诊时间？",
  } as const;
  const race = await Promise.allSettled(
    ["two", "other"].map((key) => mutate(db, mei, "mei", key, next)),
  );
  expect(race.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  await expect(mutate(db, mei, "mei", "stale", clear)).rejects.toMatchObject({
    status: 409,
  });
  const saved = await readThread(db, mei, "mei");
  expect(saved.turns.map((t) => t.text)).toEqual([turn.text, next.text]);
  if (!saved.head) throw new Error("Missing conversation");
  const cleared = await mutate(db, mei, "mei", "clear", {
    ...clear,
    after: saved.head,
  });
  await mutate(db, mei, "mei", "one", turn);
  await expect(mutate(db, mei, "mei", "late", turn)).rejects.toMatchObject({
    status: 409,
  });
  expect(await readThread(db, mei, "mei")).toEqual({
    head: cleared.id,
    turns: [],
  });
  expect(
    await db
      .prepare(
        "SELECT count(*) n FROM companion_turns WHERE text IS NOT NULL OR reply IS NOT NULL",
      )
      .first("n"),
  ).toBe(0);
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    revision: 0,
    confirmed: true,
  });
  await expect(readThread(db, mei, "mei")).rejects.toMatchObject({
    status: 404,
  });
  await expect(
    mutate(db, mei, "mei", "late2", { ...turn, after: cleared.id }),
  ).rejects.toMatchObject({ status: 409 });
});

it("accepts only a separately confirmed companion copy and never shares private history or a clinical plan", async () => {
  const f = await fixture();
  const { db, mei, lin, kai } = f;
  const grant = await confirmedManager(f);
  const invitation = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    recipient: "kai@example.test",
    scope: "view",
  });
  const other = await mutate(db, kai, "mei", "join", {
    kind: "accept",
    invitation: invitation.id,
  });
  const hidden = await readCase(db, kai, "mei");
  await mutate(db, mei, "mei", "remember", turn);
  const thread = await readThread(db, mei, "mei");
  const share = {
    kind: "shareDraft" as const,
    reviewed: true as const,
    confirmed: true as const,
    text: "Bring 3.50 mL at 5 pm",
    recipients: [grant],
  };
  for (const invalid of [
    { reviewed: false },
    { confirmed: false },
    { text: "I cannot breathe" },
    { recipients: [] },
    { recipients: [grant, grant] },
    { history: thread.head },
    { parent: "post" },
    { reply: "No change" },
  ]) {
    await expect(
      mutate(db, mei, "mei", "wrong", { ...share, ...invalid } as typeof share),
    ).rejects.toMatchObject({ status: 400 });
  }
  const input = { ...share, recipients: [grant] };
  await expect(mutate(db, lin, "mei", "wrong", input)).rejects.toMatchObject({
    status: 403,
  });
  await expect(
    mutate(db, mei, "mei", "stale", {
      ...input,
      recipients: [grant, "missing"],
    }),
  ).rejects.toMatchObject({ status: 409 });
  expect(await db.prepare("SELECT id FROM circle_updates").first()).toBeNull();
  const [a, b] = await Promise.all([
    mutate(db, mei, "mei", "post", input),
    mutate(db, mei, "mei", "post", input),
  ]);
  expect(a).toEqual(b);
  await expect(
    mutate(db, mei, "mei", "post", { ...input, text: "Bring 35 mL" }),
  ).rejects.toMatchObject({ status: 409 });
  expect(await readThread(db, mei, "mei")).toEqual(thread);
  const view = await readCase(db, lin, "mei");
  expect(view.updates).toMatchObject([
    { id: a.id, text: share.text, readers: [{ id: grant }] },
  ]);
  expect(JSON.stringify(view)).not.toContain(turn.text);
  expect(JSON.stringify(view)).not.toContain("shareDraft");
  expect(await readCase(db, kai, "mei")).toEqual(hidden);
  const change = changeFor(input, a.id, mei.id);
  expect(
    await hintFor(
      db,
      { actor: lin, grant, caseId: "mei", scope: "manage" },
      change,
    ),
  ).toBe("refresh");
  expect(
    await hintFor(
      db,
      { actor: kai, grant: other.id, caseId: "mei", scope: "view" },
      change,
    ),
  ).toBe("skip");
  await mutate(db, mei, "mei", "forget", {
    kind: "clearThread",
    after: thread.head ?? "",
    confirmed: true,
  });
  expect((await readCase(db, lin, "mei")).updates).toEqual(view.updates);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
  const replacement = await confirmedManager(f, "next");
  expect((await readCase(db, lin, "mei")).updates).toEqual([]);
  expect(
    await hintFor(
      db,
      { actor: lin, grant: replacement, caseId: "mei", scope: "manage" },
      change,
    ),
  ).toBe("skip");
  await expect(mutate(db, mei, "mei", "old", input)).rejects.toMatchObject({
    status: 409,
  });
  expect(await mutate(db, mei, "mei", "post", input)).toEqual(a);
  for (const table of [
    "plan_entries",
    "patient_snapshots",
    "notification_intents",
    "ai_runs",
    "symptom_checkins",
  ]) {
    expect(await db.prepare("SELECT count(*) n FROM " + table).first("n")).toBe(
      0,
    );
  }
});

it("verifies consent, saved replies, reviewed audiences and removal without restoring cleared turns", async () => {
  const f = await fixture();
  const { db, mei, sqlite } = f;
  const grant = await confirmedManager(f);
  const { verifyCompanion } = await import(
    "../scripts/v2/verify-companion.mjs"
  );
  const audit = () =>
    verifyCompanion(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  await mutate(db, mei, "mei", "allow", {
    kind: "dictation",
    consent: true,
    policy: "device-only-v1",
  });
  const first = await mutate(db, mei, "mei", "save", turn);
  const clear = await mutate(db, mei, "mei", "clear", {
    kind: "clearThread",
    after: first.id,
    confirmed: true,
  });
  await mutate(db, mei, "mei", "next", {
    ...turn,
    after: clear.id,
    language: "ar",
    text: "سؤال؟",
  });
  await mutate(db, mei, "mei", "post", {
    kind: "shareDraft",
    text: "Ask about 2 mL",
    recipients: [grant],
    reviewed: true,
    confirmed: true,
  });
  expect(await audit()).toEqual({
    consents: 1,
    saved: 1,
    cleared: 1,
    shared: 1,
  });
  for (const damage of [
    "UPDATE care_events SET digest='bad' WHERE kind='dictation'",
    "UPDATE companion_turns SET reply='wrong' WHERE text IS NOT NULL",
    "UPDATE companion_turns SET text='restored',language='en',reply='restored' WHERE text IS NULL",
    "UPDATE circle_updates SET body='Ask about 20 mL'",
    "DELETE FROM circle_audience",
    "UPDATE care_events SET actor='lin' WHERE kind='shareDraft'",
  ]) {
    sqlite.run("SAVEPOINT original; " + damage);
    await expect(audit()).rejects.toThrow(/companion/i);
    sqlite.run("ROLLBACK TO original; RELEASE original");
  }
});

it("pins a reviewed dictated check-in to one patient permission without saving the draft or notifying helpers", async () => {
  const f = await fixture();
  const { db, mei, lin, kai, sqlite } = f;
  const grant = await confirmedManager(f);
  const permission = {
    kind: "dictation",
    consent: true,
    policy: "device-only-v1",
    purpose: "checkin",
  } as const;
  const visit = await mutate(db, mei, "mei", "visit", {
    kind: "dictation",
    consent: true,
    policy: "device-only-v1",
  });
  const allow = await mutate(db, mei, "mei", "voice", permission);
  expect(await mutate(db, mei, "mei", "voice", permission)).toEqual(allow);
  const hint = changeFor(permission, allow.id, mei.id);
  expect(
    await hintFor(
      db,
      { actor: lin, grant, caseId: "mei", scope: "manage" },
      hint,
    ),
  ).toBe("skip");
  expect((await readCase(db, mei, "mei")).notes).toEqual([]);
  const entry = (consent: string) =>
    ({
      kind: "checkin",
      text: "I cannot breathe",
      critical: false,
      voice: { consent, reviewed: true },
    }) as const;
  const input = entry(allow.id);
  await expect(mutate(db, lin, "mei", allow.id, input)).rejects.toMatchObject({
    status: 403,
  });
  await expect(mutate(db, kai, "kai", allow.id, input)).rejects.toMatchObject({
    status: 409,
  });
  await expect(
    mutate(db, mei, "mei", visit.id, entry(visit.id)),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    mutate(db, mei, "mei", "different", input),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    mutate(db, mei, "mei", allow.id, {
      ...input,
      voice: { consent: allow.id, reviewed: false },
    } as unknown as typeof input),
  ).rejects.toMatchObject({ status: 400 });
  const saved = await mutate(db, mei, "mei", allow.id, input);
  expect(await mutate(db, mei, "mei", allow.id, input)).toEqual(saved);
  await expect(
    mutate(db, mei, "mei", allow.id, { ...input, text: "edited" }),
  ).rejects.toMatchObject({ status: 409 });
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([
    { id: saved.id, urgent: 1, alerted: 0 },
  ]);
  expect((await readCase(db, lin, "mei")).notes).toEqual([]);
  expect((await readThread(db, mei, "mei")).turns).toEqual([]);
  const { verifyCompanion } = await import(
    "../scripts/v2/verify-companion.mjs"
  );
  const audit = () =>
    verifyCompanion(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  expect(await audit()).toMatchObject({ consents: 2, saved: 0, shared: 0 });
  for (const sql of [
    "UPDATE care_events SET digest='bad' WHERE kind='checkin'",
    "UPDATE symptom_checkins SET body='modified'",
    "UPDATE care_events SET digest=(SELECT digest FROM care_events WHERE request_key='visit') WHERE request_key='voice'",
  ]) {
    sqlite.run("SAVEPOINT original; " + sql);
    await expect(audit()).rejects.toThrow(/companion/i);
    sqlite.run("ROLLBACK TO original; RELEASE original");
  }
  const old = await mutate(db, mei, "mei", "unused", permission);
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    revision: 0,
    confirmed: true,
  });
  await mutate(db, mei, "mei", "reverse", {
    kind: "restore",
    revision: 1,
    confirmed: true,
  });
  await expect(
    mutate(db, mei, "mei", old.id, entry(old.id)),
  ).rejects.toMatchObject({ status: 409 });
});

it("restricts Gemini to a consenting patient and screens urgency before calling the provider", async () => {
  const { visitQuestions } = await import("~/lib/v2/gemini.server");
  const { db, mei, lin } = await fixture();
  const env = { GEMINI_API_KEY: "fake-key", GEMINI_MODEL: "gemini-4-hydrogen" };
  const input = { text: "My practice diary", language: "en", consent: true };
  const send = vi.fn();
  for (const [actor, data, status] of [
    [lin, input, 404],
    [mei, { ...input, consent: false }, 400],
    [mei, { ...input, text: "I cannot breathe" }, 422],
    [mei, { ...input, source: { artifact: "wrong", decision: "wrong" } }, 404],
  ] as const) {
    await expect(
      visitQuestions(db, actor, "mei", data, env, send),
    ).rejects.toMatchObject({ status });
  }
  expect(send).not.toHaveBeenCalled();
  const supported = {
    quote: "practice diary",
    question: "Could we review my practice diary?",
  };
  const questions = [
    supported,
    { quote: "not in text", question: "What is next?" },
    { quote: "diary", question: "What about 12 days?" },
  ];
  send.mockImplementation(async () =>
    Response.json({
      candidates: [
        {
          finishReason: "STOP",
          content: { parts: [{ text: JSON.stringify({ questions }) }] },
        },
      ],
    }),
  );
  for (let i = 0; i < 6; i++)
    expect(await visitQuestions(db, mei, "mei", input, env, send)).toEqual({
      questions: [supported],
    });
  expect(send.mock.calls[0]?.[1].body).not.toContain(env.GEMINI_API_KEY);
  await expect(
    visitQuestions(db, mei, "mei", input, env, send),
  ).rejects.toMatchObject({ status: 429 });
  expect(send).toHaveBeenCalledTimes(6);
  expect(await readThread(db, mei, "mei")).toMatchObject({ turns: [] });
});
