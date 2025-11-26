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
  let generatePromptSuggestions: typeof import("~/lib/services/assistant-workspace.server").generatePromptSuggestions;
  let synthesizeAssistantReply: typeof import("~/lib/services/assistant-workspace.server").synthesizeAssistantReply;
  let updateUsageCounters: typeof import("~/lib/services/assistant-workspace.server").updateUsageCounters;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/assistant-workspace.server");
    createAssistantSessionRecord = module.createAssistantSessionRecord;
    generatePromptSuggestions = module.generatePromptSuggestions;
    synthesizeAssistantReply = module.synthesizeAssistantReply;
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

  it("generates contextual prompt suggestions for flagged biomarkers", () => {
    const context: AssistantWorkspaceContext = {
      documents: [],
      timeline: [],
      selfReports: [],
      biomarkers: [
        {
          id: "reading-1",
          biomarker: "WBC",
          resultType: "numeric",
          value: 14.2,
          unit: "k/µL",
          referenceMin: 4.0,
          referenceMax: 10.0,
          isFlagged: true,
          observedAt: new Date().toISOString(),
          stringValue: null,
          documentId: null,
        },
      ],
    };

    const suggestions = generatePromptSuggestions(context, "patient");
    expect(suggestions).not.toHaveLength(0);
    expect(suggestions[0]?.id).toMatch(/^biomarker-/);
    expect(suggestions[0]?.prompt).toContain("WBC");
  });

  it("synthesizes a structured markdown reply with care context", async () => {
    const patientId = await seedUser();
    const context: AssistantWorkspaceContext = {
      documents: [
        {
          id: "doc-1",
          title: "Oncology follow-up notes",
          documentType: "note",
          sourceType: "upload",
          status: "ready",
          priority: "standard",
          uploadedAt: new Date().toISOString(),
          storageKey: "docs/doc-1.pdf",
          checksum: "abc123",
          latestJob: undefined,
          insight: undefined,
        },
      ],
      timeline: [
        {
          id: "event-1",
          eventType: "appointment",
          eventDate: new Date(Date.now() + 86_400_000).toISOString(),
          title: "Chemo infusion",
          description: "Cycle 2 Day 1",
          documentId: null,
        },
      ],
      biomarkers: [
        {
          id: "bio-1",
          biomarker: "Absolute neutrophils",
          resultType: "numeric",
          value: 1.2,
          unit: "k/µL",
          referenceMin: 1.8,
          referenceMax: 6.3,
          isFlagged: true,
          observedAt: new Date().toISOString(),
          stringValue: null,
          documentId: null,
        },
      ],
      selfReports: [
        {
          id: "sr-1",
          recordedAt: new Date().toISOString(),
          category: "Symptoms",
          symptom: "Nausea",
          severity: "moderate",
          notes: "Feeling more tired than usual.",
        },
      ],
    };

    const reply = await synthesizeAssistantReply(
      patientId,
      "What should I focus on today?",
      context,
    );

    expect(reply.content).toContain("## What should I focus on today");
    expect(reply.content).toContain("Biomarker alerts");
    expect(reply.tokenEstimate).toBeGreaterThan(0);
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
});
