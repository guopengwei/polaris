// @vitest-environment node

import { expect, it } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { chooseDelivery } from "~/lib/v2/delivery.server";
import {
  applyCredential,
  dispatchIntent,
  repairCoverage,
  reviewCredential,
  teamInbox,
} from "~/lib/v2/team.server";
import {
  fixture,
  nurseAudience,
  passAcknowledgmentDeadline,
} from "./mocks/care-space";

it("keeps a shared urgent log with its assigned nurse until human acknowledgment", async () => {
  const { db, mei, nora, reviewer, lin } = await fixture();
  const invite = await mutate(db, mei, "mei", "n", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "nurse",
  });
  const { id: grant } = await mutate(db, nora, "mei", "accept", {
    kind: "accept",
    invitation: invite.id,
  });
  expect(await teamInbox(db, nora)).toEqual([]);
  await expect(reviewCredential(db, lin, nora.id, true)).rejects.toMatchObject({
    status: 403,
  });
  const report = {
    kind: "checkin" as const,
    text: "I cannot breathe",
    critical: false,
    team: grant,
  };
  await expect(mutate(db, mei, "mei", "share", report)).rejects.toMatchObject({
    status: 409,
  });
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  await chooseDelivery(db, nora, true);
  const { id } = await mutate(db, mei, "mei", "share", {
    ...report,
    ...(await nurseAudience(db, grant)),
  });
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([
    {
      urgent: 1,
      alerted: 1,
      state: "open",
      assignee: "nora",
      repliedBy: null,
      repliedAt: null,
      due: expect.any(Number),
    },
  ]);
  expect(await teamInbox(db, nora)).toMatchObject([
    {
      id,
      state: "open",
      text: report.text,
      recorded: expect.any(Number),
      assignee: "nora",
      waitMinutes: expect.any(Number),
    },
  ]);
  expect(await teamInbox(db, lin)).toEqual([]);
  const sent: string[] = [];
  const send = async (token: string) => {
    sent.push(token);
    return "fake-receipt";
  };
  await dispatchIntent(db, id, send);
  await dispatchIntent(db, id, send);
  expect(sent).toEqual([id]);
  expect((await teamInbox(db, nora))[0]?.state).toBe("open");
  await mutate(db, nora, "mei", "ack", {
    kind: "acknowledge",
    item: id,
    revision: 1,
  });
  await mutate(db, nora, "mei", "reply", {
    kind: "respond",
    item: id,
    revision: 2,
    text: "Received for the synthetic drill.",
  });
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([
    {
      state: "resolved",
      reply: "Received for the synthetic drill.",
      repliedBy: "nora",
      repliedAt: expect.any(Number),
      assignee: null,
      due: null,
    },
  ]);
  expect(await teamInbox(db, nora)).toEqual([]);
});

it("matches simultaneous nurse replies to their own check-ins and withholds a swapped response", async () => {
  const { db, sqlite, mei, nora, reviewer } = await fixture();
  const instant = Math.floor(Date.now() / 1000);
  sqlite.create_function("unixepoch", () => instant);
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  const invite = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "nurse",
  });
  const { id: grant } = await mutate(db, nora, "mei", "join", {
    kind: "accept",
    invitation: invite.id,
  });
  const audience = await nurseAudience(db, grant);
  for (const key of ["one", "two"]) {
    const { id: item } = await mutate(db, mei, "mei", key, {
      kind: "checkin",
      text: key,
      critical: false,
      ...audience,
    });
    await mutate(db, nora, "mei", `ack-${key}`, {
      kind: "acknowledge",
      item,
      revision: 1,
    });
    await mutate(db, nora, "mei", key, {
      kind: "respond",
      text: `Response ${key}`,
      item,
      revision: 2,
    });
  }
  const notes = async () => (await readCase(db, mei, "mei")).notes;
  const original = await notes();
  expect(original).toMatchObject([
    { text: "two", reply: "Response two", repliedAt: instant },
    { text: "one", reply: "Response one", repliedAt: instant },
  ]);
  expect(JSON.stringify(original)).not.toContain("digests");
  sqlite.run(
    "UPDATE care_escalations SET reply='Response two' WHERE reply='Response one'",
  );
  expect(await notes()).toMatchObject([
    { text: "two", reply: "Response two", repliedAt: instant },
    { text: "one", reply: null, repliedBy: null, repliedAt: null },
  ]);
});

it("suppresses revoked delivery and leaves overdue work visible for backup", async () => {
  const { db, mei, nora, reviewer, sqlite } = await fixture();
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  await chooseDelivery(db, nora, true);
  const invite = await mutate(db, mei, "mei", "n", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "nurse",
  });
  const { id: grant } = await mutate(db, nora, "mei", "accept", {
    kind: "accept",
    invitation: invite.id,
  });
  const { id } = await mutate(db, mei, "mei", "send", {
    kind: "checkin",
    text: "test",
    critical: true,
    ...(await nurseAudience(db, grant)),
  });
  passAcknowledgmentDeadline(sqlite);
  const { health } = await import("~/lib/v2/repair.server");
  expect(await health(db)).toMatchObject({ overdue: 1, backup: 0 });
  expect(await teamInbox(db, nora)).toMatchObject([
    { state: "overdue", revision: 1 },
  ]);
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([
    { state: "overdue", assignee: "nora", due: expect.any(Number) },
  ]);
  await repairCoverage(db);
  expect(await teamInbox(db, nora)).toMatchObject([{ state: "overdue" }]);
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
  expect(await health(db)).toMatchObject({ overdue: 0, backup: 1 });
  await dispatchIntent(db, id, async () => {
    throw new Error("must not send");
  });
  expect(await teamInbox(db, nora)).toEqual([]);
  expect((await readCase(db, mei, "mei")).notes).toMatchObject([
    { state: "backup", assignee: null, due: null },
  ]);
  await expect(
    mutate(db, nora, "mei", "ack", {
      kind: "acknowledge",
      item: id,
      revision: 2,
    }),
  ).rejects.toMatchObject({ status: 404 });
});

it("withholds case membership and shared tasks outside current verified scope", async () => {
  const { db, mei, nora, reviewer, sqlite } = await fixture();
  const { inbox } = await import("~/lib/v2/care.server");
  const i = await mutate(db, mei, "mei", "n", {
    kind: "invite",
    scope: "nurse",
    recipient: "nora@example.test",
  });
  const { id } = await mutate(db, nora, "mei", "a", {
    kind: "accept",
    invitation: i.id,
  });
  expect((await inbox(db, nora)).cases).toEqual([]);
  await expect(readCase(db, nora, "mei")).rejects.toMatchObject({
    status: 404,
  });
  await expect(
    mutate(db, mei, "mei", "task", {
      kind: "task",
      text: "ride",
      recipients: [id],
    }),
  ).rejects.toMatchObject({ status: 409 });
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  await chooseDelivery(db, nora, true);
  expect((await readCase(db, nora, "mei")).access.scope).toBe("nurse");
  sqlite.run("UPDATE credential_reviews SET expires=0");
  expect((await inbox(db, nora)).cases).toEqual([]);
  await expect(readCase(db, nora, "mei")).rejects.toMatchObject({
    status: 404,
  });
});

it("quarantines unknown send outcomes instead of sending again", async () => {
  const { db, mei, nora, reviewer } = await fixture();
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  await chooseDelivery(db, nora, true);
  const invite = await mutate(db, mei, "mei", "n", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "nurse",
  });
  const { id: team } = await mutate(db, nora, "mei", "a", {
    kind: "accept",
    invitation: invite.id,
  });
  const { id } = await mutate(db, mei, "mei", "send", {
    kind: "checkin",
    text: "Synthetic",
    critical: true,
    ...(await nurseAudience(db, team)),
  });
  let sent = 0;
  const lost = async () => {
    sent++;
    throw new Error("Lost receipt");
  };
  await expect(dispatchIntent(db, id, lost)).rejects.toThrow();
  await dispatchIntent(db, id, lost);
  expect(sent).toBe(1);
  const { health } = await import("~/lib/v2/repair.server");
  expect(await health(db)).toMatchObject({
    unknownSends: 1,
    unacknowledged: 1,
  });
});

it("requires opt-in before assignment and suppresses stale delivery after opt-out, address change or downgrade", async () => {
  const { db, mei, nora, reviewer, sqlite } = await fixture();
  const { chooseDelivery, deliveryEnabled } = await import(
    "~/lib/v2/delivery.server"
  );
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  const inv = await mutate(db, mei, "mei", "n", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "nurse",
  });
  const { id: team } = await mutate(db, nora, "mei", "a", {
    kind: "accept",
    invitation: inv.id,
  });
  const notify = async (key: string) =>
    (
      await mutate(db, mei, "mei", key, {
        kind: "checkin",
        ...(await nurseAudience(db, team)),
        text: "Sample",
        critical: false,
      })
    ).id;
  const send = async () => {
    throw new Error("not authorized");
  };
  expect(await deliveryEnabled(db, nora)).toBe(false);
  const old = await notify("old");
  await chooseDelivery(db, nora, true);
  expect(await deliveryEnabled(db, nora)).toBe(true);
  await dispatchIntent(db, old, send);
  const revoked = await notify("new");
  await chooseDelivery(db, nora, false);
  await chooseDelivery(db, nora, true);
  await dispatchIntent(db, revoked, send);
  const moved = await notify("moved");
  sqlite.run("UPDATE user SET email='new@example.test' WHERE id='nora'");
  await dispatchIntent(db, moved, send);
  expect(await deliveryEnabled(db, nora)).toBe(false);
  await chooseDelivery(db, nora, true);
  const lower = await notify("lower");
  await mutate(db, mei, "mei", "view", { kind: "downgrade", grant: team });
  await dispatchIntent(db, lower, send);
  expect(
    await db
      .prepare(
        "select count(*) n from notification_intents where state='suppressed'",
      )
      .first("n"),
  ).toBe(4);
  expect(await teamInbox(db, nora)).toEqual([]);
});

it("reconciles a lost fixture receipt without retrying delivery or acknowledging the item", async () => {
  const { db, mei, nora, reviewer } = await fixture();
  const { acceptFixtureNotice, claimNotice, reconcileReceipts } = await import(
    "~/lib/v2/delivery.server"
  );
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  await chooseDelivery(db, nora, true);
  const inv = await mutate(db, mei, "mei", "n", {
    kind: "invite",
    recipient: "nora@example.test",
    scope: "nurse",
  });
  const { id: team } = await mutate(db, nora, "mei", "a", {
    kind: "accept",
    invitation: inv.id,
  });
  const { id } = await mutate(db, mei, "mei", "one", {
    kind: "checkin",
    ...(await nurseAudience(db, team)),
    text: "Sample",
    critical: false,
  });
  const attempt = await claimNotice(db, id, "fixture");
  if (!attempt) throw Error("Expected an active fixture claim");
  expect(await acceptFixtureNotice(db, id, attempt)).toBeTruthy();
  // Drop the reply before recording the receipt on the outbox.
  expect(
    await db
      .prepare("SELECT state FROM notification_intents WHERE id=?")
      .bind(id)
      .first("state"),
  ).toBe("sending");
  await reconcileReceipts(db);
  await reconcileReceipts(db);
  expect(
    await db
      .prepare("SELECT state FROM notification_intents WHERE id=?")
      .bind(id)
      .first("state"),
  ).toBe("sent");
  expect(await teamInbox(db, nora)).toMatchObject([{ id, state: "open" }]);
});

it("requires separate application and approval and limits a multi-case navigator to assigned transport", async () => {
  const { db, mei, kai, lin, reviewer, sqlite } = await fixture();
  const { applyCredential } = await import("~/lib/v2/team.server");
  const { inbox, requireCaseCapability } = await import("~/lib/v2/care.server");
  await expect(
    reviewCredential(db, reviewer, lin.id, true, "navigator"),
  ).rejects.toMatchObject({ status: 403 });
  await applyCredential(db, lin, "navigator");
  await expect(
    reviewCredential(db, reviewer, lin.id, true, "nurse"),
  ).rejects.toMatchObject({ status: 403 });
  for (const owner of [mei, kai]) {
    const inv = await mutate(db, owner, owner.id, "invite", {
      kind: "invite",
      recipient: "lin@example.test",
      scope: "navigator",
    });
    await mutate(db, lin, owner.id, owner.id, {
      kind: "accept",
      invitation: inv.id,
    });
  }
  expect((await inbox(db, lin)).cases).toEqual([]);
  await reviewCredential(db, reviewer, lin.id, true, "navigator");
  expect((await inbox(db, lin)).cases.map((c) => c.id)).toEqual(["kai", "mei"]);
  const { grant } = await requireCaseCapability(db, lin, "mei", "task.claim");
  if (!grant) throw new Error("Expected a confirmed navigator assignment");
  const { id: task } = await mutate(db, mei, "mei", "transport", {
    kind: "task",
    text: "Ride",
    recipients: [grant],
  });
  expect(await assignedWork(db, lin)).toMatchObject([
    { caseId: "mei", action: "claim", target: task },
  ]);
  await mutate(db, lin, "mei", "claim", { kind: "claim", task, revision: 1 });
  expect((await readCase(db, lin, "kai")).tasks).toEqual([]);
  expect(await teamInbox(db, lin)).toEqual([]);
  await expect(
    requireCaseCapability(db, lin, "mei", "handoff.respond"),
  ).rejects.toMatchObject({ status: 403 });
  await expect(
    requireCaseCapability(db, lin, "mei", "fact.attest"),
  ).rejects.toMatchObject({ status: 403 });
  sqlite.run("UPDATE credential_reviews SET expires=0");
  expect(await assignedWork(db, lin)).toEqual([]);
  await repairCoverage(db);
  expect((await inbox(db, lin)).cases).toEqual([]);
  expect((await readCase(db, mei, "mei")).tasks[0]?.assignee).toBeNull();
});

it("alerts on the final queue failure without logging a key and still acknowledges independent work", async () => {
  const { default: ops } = await import("@workers/ops");
  const { vi } = await import("vitest");
  const { db } = await fixture();
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const retry = vi.fn();
  const ack = vi.fn();
  const env = {
    ENVIRONMENT: "development",
    CARE_SPACE_MODE: "fixture",
    DB: db,
    R2: { head: async () => null },
  } as unknown as Parameters<typeof ops.queue>[1];
  const queue = (attempts: number) =>
    ops.queue(
      {
        messages: [
          { body: { outboxId: "a".repeat(32) }, attempts, ack, retry },
          {
            body: { outboxId: "room-" + "b".repeat(32) },
            attempts,
            ack,
            retry,
          },
        ],
      } as unknown as Parameters<typeof ops.queue>[0],
      env,
    );
  try {
    await queue(1);
    expect(error).not.toHaveBeenCalled();
    await queue(4);
    expect(error).toHaveBeenCalledOnce();
    expect(JSON.stringify(error.mock.calls)).not.toContain("a".repeat(32));
    expect(retry).toHaveBeenCalledTimes(2);
    expect(ack).toHaveBeenCalledTimes(2);
  } finally {
    error.mockRestore();
  }
});

it("keeps repair and delivery independent when one scheduled subsystem fails", async () => {
  const { default: ops } = await import("@workers/ops");
  const { vi } = await import("vitest");
  const { db, sqlite } = await fixture();
  const key = "b".repeat(32);
  sqlite.run("INSERT INTO runtime_probes(id,rendered) VALUES(?,unixepoch())", [
    key,
  ]);
  sqlite.run("INSERT INTO room_intents VALUES('mei','room-123',0)");
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const workflow = { createBatch: vi.fn() };
  const env = {
    ENVIRONMENT: "development",
    CARE_SPACE_MODE: "fixture",
    DB: db,
    R2: { head: async () => ({}) },
    CARE_CASE_ROOM: {
      getByName: () => {
        throw new Error("private room issue");
      },
    },
    ANALYSIS_WORKFLOW: workflow,
    DOCUMENT_WORKFLOW: workflow,
    RENDER_WORKFLOW: workflow,
  } as unknown as Parameters<typeof ops.scheduled>[1];
  try {
    await expect(ops.scheduled({} as ScheduledController, env)).rejects.toThrow(
      /repair/i,
    );
    expect(
      await db
        .prepare("SELECT delivered FROM runtime_probes WHERE id=?")
        .bind(key)
        .first("delivered"),
    ).toBeGreaterThan(0);
    expect(
      await db.prepare("SELECT count(*) n FROM room_intents").first("n"),
    ).toBe(1);
    expect(error).toHaveBeenCalled();
    expect(JSON.stringify(error.mock.calls)).not.toContain(
      "private room issue",
    );
  } finally {
    error.mockRestore();
  }
});

import { inspectSource } from "~/lib/v2/attestation.server";
import { assignedWork } from "~/lib/v2/work.server";
import { reportCase } from "./mocks/v2-reports";

it("lists only current, outstanding physician assignments without including the brief or excerpt", async () => {
  const { db, mei, nora, lin, storage, share, sqlite } = await reportCase();
  const first = await share("Private sample");
  expect(await assignedWork(db, lin)).toEqual([]);
  expect(await assignedWork(db, nora)).toEqual([
    {
      action: "inspect",
      patient: "mei",
      caseId: "mei",
      target: first.assignment,
      waitMinutes: 0,
    },
  ]);
  await inspectSource(db, storage, nora, "mei", first.assignment);
  expect(await assignedWork(db, nora)).toMatchObject([
    { action: "attest", target: first.assignment },
  ]);
  await first.attest();
  expect(await assignedWork(db, nora)).toEqual([]);
  const second = await share("Revised sample");
  await mutate(db, mei, "mei", "remove", {
    kind: "withdraw",
    document: second.document,
    revision: 2,
  });
  expect(await assignedWork(db, nora)).toEqual([]);
  await share("New sample");
  expect(await assignedWork(db, nora)).toHaveLength(1);
  sqlite.run("UPDATE credential_reviews SET expires=0");
  expect(await assignedWork(db, nora)).toEqual([]);
});

it("binds approval and withdrawal to the reviewed application and prior standing", async () => {
  const { db, sqlite, nora, reviewer, lin } = await fixture();
  const { credentialQueue } = await import("~/lib/v2/credentials.server");
  const application = { key: crypto.randomUUID(), previous: null };
  const first = await applyCredential(db, nora, "nurse", application);
  expect(await credentialQueue(db, lin)).toBeNull();
  const [row] = (await credentialQueue(db, reviewer)) ?? [];
  expect(row).toMatchObject({
    subject: "nora",
    scope: "nurse",
    application: first.id,
    previous: null,
    activeUntil: null,
  });
  const expected = {
    key: crypto.randomUUID(),
    previous: null,
    application: first.id,
  };
  const decide = (
    approval: boolean,
    review: NonNullable<Parameters<typeof reviewCredential>[5]> = expected,
  ) => reviewCredential(db, reviewer, "nora", approval, "nurse", review);
  const outcomes = await Promise.allSettled([
    decide(true),
    decide(true, { ...expected, key: crypto.randomUUID() }),
  ]);
  expect(outcomes.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const active = (await credentialQueue(db, reviewer))?.[0];
  expect(active?.activeUntil).toBeGreaterThan(0);
  if (!active?.previous) throw new Error("Missing review receipt");
  const confirmed = { ...expected, key: active.previous };
  expect(await decide(true, confirmed)).toEqual({ id: active?.previous });
  await expect(decide(false, confirmed)).rejects.toMatchObject({ status: 409 });
  const withdraw = {
    key: crypto.randomUUID(),
    previous: confirmed.key,
    application: null,
  };
  const stopped = await reviewCredential(
    db,
    reviewer,
    "nora",
    false,
    "nurse",
    withdraw,
  );
  expect(await credentialQueue(db, reviewer)).toEqual([]);
  expect(await applyCredential(db, nora, "nurse", application)).toEqual(first);
  expect(await credentialQueue(db, reviewer)).toEqual([]);
  await expect(
    applyCredential(db, nora, "nurse", {
      key: crypto.randomUUID(),
      previous: null,
    }),
  ).rejects.toMatchObject({ status: 409 });
  const second = await applyCredential(db, nora, "nurse", {
    key: crypto.randomUUID(),
    previous: stopped.id,
  });
  await expect(
    decide(true, { ...expected, key: crypto.randomUUID() }),
  ).rejects.toMatchObject({ status: 409 });
  expect(await decide(true, confirmed)).toEqual({ id: confirmed.key });
  expect((await credentialQueue(db, reviewer))?.[0]?.application).toBe(
    second.id,
  );
  const changed = {
    key: crypto.randomUUID(),
    previous: stopped.id,
    application: second.id,
  };
  const approved = await reviewCredential(
    db,
    reviewer,
    "nora",
    true,
    "nurse",
    changed,
  );
  await expect(
    reviewCredential(db, reviewer, "nora", false, "nurse", {
      ...withdraw,
      key: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ status: 409 });
  expect(
    await reviewCredential(db, reviewer, "nora", false, "nurse", withdraw),
  ).toEqual(stopped);
  expect((await credentialQueue(db, reviewer))?.[0]?.previous).toBe(
    approved.id,
  );
  sqlite.run("DELETE FROM credential_reviewers");
  expect(await credentialQueue(db, reviewer)).toBeNull();
  await expect(decide(true, confirmed)).rejects.toMatchObject({ status: 403 });
});
