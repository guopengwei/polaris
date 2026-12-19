// @vitest-environment node
import { expect, it, vi } from "vitest";
import {
  createAssistantThread,
  deleteAssistantThread,
  readAssistantThreads,
  sendAssistantMessage,
} from "~/lib/v2/assistant.server";
import { mutate } from "~/lib/v2/care.server";
import { google, insightCase } from "./mocks/insight-case";

it("bypasses urgent turns, verifies indexed citations, replays a pair and redacts stale history", async () => {
  const { ctx, selection, document, db } = await insightCase();
  const { id } = await createAssistantThread(ctx, {
    ...selection,
    title: "Private title",
  });
  const read = () => readAssistantThreads(ctx, id);
  const answer = {
    answer: "The biopsy is pending.",
    citations: [{ source: 0, quote: "Biopsy pending", offset: 31 }],
    questions: ["When is the result expected?"],
  };
  const provider = google(answer);
  const send = vi.fn(provider.send);
  const urgent = {
    key: "help",
    message: "I cannot breathe",
    revision: 0,
    language: "en",
    consent: false,
  };
  await sendAssistantMessage(ctx, id, urgent, { ...provider, send });
  expect(send).not.toHaveBeenCalled();
  const data = {
    ...urgent,
    message: "What is pending?",
    key: "ask",
    revision: 1,
    consent: true,
  };
  const first = await sendAssistantMessage(ctx, id, data, {
    ...provider,
    send,
  });
  expect(
    await sendAssistantMessage(ctx, id, data, { ...provider, send }),
  ).toEqual(first);
  expect(send).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(send.mock.calls)).not.toContain("cannot breathe");
  const messages = (await read()).current?.messages;
  expect(messages).toHaveLength(4);
  expect(messages?.[3]?.citations[0]).toMatchObject({
    document,
    decision: selection.snapshot,
    quote: "Biopsy pending",
  });
  await mutate(db, ctx.actor, "mei", "withdraw", {
    kind: "withdraw",
    document,
    revision: 2,
  });
  expect(JSON.stringify(await read())).not.toMatch(
    /Private title|cannot breathe|pending/,
  );
  await expect(
    sendAssistantMessage(ctx, id, data, provider),
  ).rejects.toMatchObject({ status: 409 });
  await deleteAssistantThread(ctx, id);
  expect(
    await db
      .prepare("select count(*) n from record_assistant_messages")
      .first("n"),
  ).toBe(0);
});

it("rejects unsupported answers, races and deletion while a response is pending", async () => {
  const { ctx, selection } = await insightCase();
  const { id } = await createAssistantThread(ctx, selection);
  const data = {
    key: "one",
    revision: 0,
    language: "zh",
    message: "What is known?",
    consent: true,
  };
  const insufficient = { answer: "", citations: [], questions: [] };
  for (const citations of [
    [],
    [{ source: 1, quote: "Biopsy", offset: 31 }],
    [{ source: 0, quote: "Biopsy", offset: 2 }],
  ]) {
    await expect(
      sendAssistantMessage(
        ctx,
        id,
        data,
        google({
          ...insufficient,
          answer: "The biopsy is pending.",
          citations,
        }),
      ),
    ).rejects.toMatchObject({ status: 502 });
  }
  const later = google(insufficient, () =>
    sendAssistantMessage(
      ctx,
      id,
      { ...data, key: "winner" },
      google(insufficient),
    ),
  );
  await expect(
    sendAssistantMessage(ctx, id, data, later),
  ).rejects.toMatchObject({ status: 409 });
  const saved = await readAssistantThreads(ctx, id);
  expect(saved.current?.messages).toHaveLength(2);
  expect(saved.current?.messages[1]?.content).toMatch(/足够/);
  await expect(
    sendAssistantMessage(
      ctx,
      id,
      { ...data, revision: 1 },
      google(insufficient, () => deleteAssistantThread(ctx, id)),
    ),
  ).rejects.toMatchObject({ status: 409 });
  expect((await readAssistantThreads(ctx, id)).current).toBeNull();
});

import { assistantContext } from "~/lib/v2/assistant-context";

it("drops oldest complete pairs and never includes urgent history inside the UTF-8 budget", () => {
  const messages = Array.from({ length: 26 }, (_, i) => ({
    role: i % 2 ? ("assistant" as const) : ("user" as const),
    content: String(i),
    acute: i === 23 || i === 22 ? 1 : 0,
  }));
  const context = assistantContext([], messages, "Next");
  expect(context?.history).toHaveLength(20);
  expect(context?.history[0]?.content).toEqual("4");
  expect(context?.history.some((m) => m.content === "22")).toBe(false);
  expect(assistantContext(["病".repeat(22000)], messages, "Next")).toBeNull();
  expect(
    assistantContext(["病".repeat(21700)], messages, "Next")?.history.length,
  ).toBeLessThan(20);
});

it("rejects throttled or interrupted generations and session loss before saving either message", async () => {
  const { ctx, selection, sqlite } = await insightCase();
  const { id } = await createAssistantThread(ctx, selection);
  const msg = {
    key: "post",
    revision: 0,
    message: "What was recorded?",
    language: "en",
    consent: true,
  };
  const provider = google(
    { answer: "", questions: [], citations: [] },
    async () => sqlite.run("UPDATE session SET expiresAt=0"),
  );
  for (const [response, status] of [
    [new Response(null, { status: 429 }), 429],
    [
      Response.json({
        candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [] } }],
      }),
      502,
    ],
  ] as const) {
    await expect(
      sendAssistantMessage(ctx, id, msg, {
        ...provider,
        send: async () => response,
      }),
    ).rejects.toMatchObject({ status });
  }
  await expect(
    sendAssistantMessage(ctx, id, msg, provider),
  ).rejects.toMatchObject({ status: 404 });
  expect(sqlite.exec("SELECT * FROM record_assistant_messages")).toEqual([]);
});
