import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  assistantMessages,
  assistantSessions,
  assistantUsageDaily,
  user,
} from "~/lib/database/schema";
import type { AssistantWorkspaceContext } from "~/lib/services/assistant-workspace.server";

import { createTestContext } from "./utils/test-env";

describe("assistant workspace services", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let createAssistantSessionRecord: typeof import("~/lib/services/assistant-workspace.server").createAssistantSessionRecord;
  let deleteAssistantSession: typeof import("~/lib/services/assistant-workspace.server").deleteAssistantSession;
  let generatePromptSuggestions: typeof import("~/lib/services/assistant-workspace.server").generatePromptSuggestions;
  let updateUsageCounters: typeof import("~/lib/services/assistant-workspace.server").updateUsageCounters;

  beforeAll(async () => {
    context = await createTestContext({ maxBoundParameters: 100 });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/assistant-workspace.server");
    createAssistantSessionRecord = module.createAssistantSessionRecord;
    deleteAssistantSession = module.deleteAssistantSession;
    generatePromptSuggestions = module.generatePromptSuggestions;
    updateUsageCounters = module.updateUsageCounters;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(assistantMessages).run();
    await db.delete(assistantSessions).run();
    await db.delete(assistantUsageDaily).run();
  });

  async function seedUser() {
    const { db } = context;
    const id = randomUUID();
    const now = new Date();
    await db.insert(user).values({
      id,
      email: `${id}@example.com`,
      name: "Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  }

  it("reads titles and latest previews for histories above the D1 bind limit", async () => {
    const { db } = context;
    const patientId = await seedUser();
    const now = Date.now();
    for (let i = 0; i < 105; i++) {
      await db.insert(assistantSessions).values({
        id: `synthetic-session-${i}`,
        patientId,
        sessionType: "patient",
        status: "active",
        contextVersion: 1,
        startedAt: new Date(now - 10_000),
        lastActiveAt: new Date(now),
      });
    }
    for (const [i, role, content] of [
      [0, "user", "First synthetic note"],
      [1, "user", "Intermediate synthetic note"],
      [2, "assistant", "Last synthetic reply"],
    ] as const) {
      await db.insert(assistantMessages).values({
        id: `synthetic-message-${i}`,
        sessionId: "synthetic-session-0",
        patientId,
        role,
        content,
        createdAt: new Date(now - 4000 + i * 1000),
      });
    }
    const { listAssistantThreads } = await import(
      "~/lib/services/assistant-workspace.server"
    );
    const threads = await listAssistantThreads(patientId);
    expect(threads).toHaveLength(105);
    expect(
      threads.find(({ id }) => id === "synthetic-session-0"),
    ).toMatchObject({
      title: "First synthetic note",
      messagePreview: "Last synthetic reply",
      messageCount: 3,
    });
  });

  it("creates a new session with an onboarding message", async () => {
    const { db } = context;
    const patientId = await seedUser();

    const session = await createAssistantSessionRecord(patientId);
    const stored = await db.query.assistantSessions.findFirst({
      where: eq(assistantSessions.id, session.id),
    });
    const messages = await db
      .select()
      .from(assistantMessages)
      .where(eq(assistantMessages.sessionId, session.id));

    expect(stored?.patientId).toBe(patientId);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.role).toBe("assistant");
    expect(messages[0]?.content).toContain(
      "Hi there! I'm your Polaris assistant",
    );
  });

  it("honors the requested language when composing the welcome message", async () => {
    const { db } = context;
    const patientId = await seedUser();

    await createAssistantSessionRecord(patientId, { language: "es" });

    const [message] = await db
      .select()
      .from(assistantMessages)
      .where(eq(assistantMessages.patientId, patientId))
      .limit(1);

    expect(message?.content).toContain("Por favor responde en español.");
    const metadata = message?.metadata
      ? (JSON.parse(message.metadata) as Record<string, unknown>)
      : null;
    expect(metadata?.language).toBe("es");
  });

  it("deletes only a session owned by the requesting actor and cascades its messages", async () => {
    const { db } = context;
    const patientId = await seedUser();
    const otherPatientId = await seedUser();
    const session = await createAssistantSessionRecord(patientId);

    await deleteAssistantSession(patientId, session.id, {
      actorId: otherPatientId,
      actorRole: "patient",
    });

    expect(
      await db.query.assistantSessions.findFirst({
        where: eq(assistantSessions.id, session.id),
      }),
    ).toBeDefined();

    await deleteAssistantSession(patientId, session.id, {
      actorId: patientId,
      actorRole: "patient",
    });

    expect(
      await db.query.assistantSessions.findFirst({
        where: eq(assistantSessions.id, session.id),
      }),
    ).toBeUndefined();
    expect(
      await db
        .select()
        .from(assistantMessages)
        .where(eq(assistantMessages.sessionId, session.id)),
    ).toHaveLength(0);
  });

  it("generates contextual prompt suggestions for flagged biomarkers", () => {
    const context: AssistantWorkspaceContext = {
      summary: [
        "# Patient Context Snapshot",
        "Generated at: 2024-03-01T00:00:00.000Z",
        "",
        "## Biomarkers",
        "| Biomarker | Value | Range | Flagged | Observed |",
        "| --- | --- | --- | --- | --- |",
        "| WBC | 14.2 k/µL | 4.0-11.0 k/µL | yes | 2024-03-01 |",
      ].join("\n"),
    };

    const suggestions = generatePromptSuggestions(context, "patient");
    expect(suggestions).not.toHaveLength(0);
    expect(suggestions[0]?.id).toMatch(/^biomarker-/);
    expect(suggestions[0]?.prompt).toContain("WBC");
  });

  it("tracks usage counters across multiple calls", async () => {
    const { db } = context;
    const patientId = await seedUser();

    await updateUsageCounters(patientId, {
      prompts: 1,
      responses: 1,
      tokensPrompt: 120,
      tokensCompletion: 400,
    });

    await updateUsageCounters(patientId, {
      prompts: 2,
      responses: 1,
      tokensPrompt: 200,
      tokensCompletion: 250,
    });

    const usage = await db.query.assistantUsageDaily.findMany({
      where: eq(assistantUsageDaily.patientId, patientId),
    });

    expect(usage).toHaveLength(1);
    expect(usage[0]?.prompts).toBe(3);
    expect(usage[0]?.responses).toBe(2);
    expect(usage[0]?.tokensPrompt).toBe(320);
    expect(usage[0]?.tokensCompletion).toBe(650);
  });

  it("merges concurrent usage counter updates into one daily row", async () => {
    const { db } = context;
    const patientId = await seedUser();

    await Promise.all([
      updateUsageCounters(patientId, {
        prompts: 1,
        responses: 0,
        tokensPrompt: 100,
        tokensCompletion: 0,
      }),
      updateUsageCounters(patientId, {
        prompts: 2,
        responses: 1,
        tokensPrompt: 200,
        tokensCompletion: 300,
      }),
      updateUsageCounters(patientId, {
        prompts: 3,
        responses: 1,
        tokensPrompt: 50,
        tokensCompletion: 25,
      }),
    ]);

    const usage = await db.query.assistantUsageDaily.findMany({
      where: eq(assistantUsageDaily.patientId, patientId),
    });

    expect(usage).toHaveLength(1);
    expect(usage[0]?.prompts).toBe(6);
    expect(usage[0]?.responses).toBe(2);
    expect(usage[0]?.tokensPrompt).toBe(350);
    expect(usage[0]?.tokensCompletion).toBe(325);
  });
});
