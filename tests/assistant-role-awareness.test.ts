import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { and, eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  buildRoleAwareSystemPrompt,
  buildRoleAwareWelcomeMessage,
  getPromptTemplate,
  getRoleAwarePromptSuggestions,
} from "~/lib/assistant/prompts";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import {
  assistantMessages,
  assistantSessions,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import {
  createAssistantSessionRecord,
  ensureAssistantSession,
  verifyCaregiverAccess,
} from "~/lib/services/assistant-workspace.server";
import { createTestContext } from "./utils/test-env";

describe("assistant role awareness", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const { db } = context;
    await db.delete(assistantMessages).run();
    await db.delete(assistantSessions).run();
    await db.delete(patientCaregivers).run();
    await db.delete(user).run();
  });

  afterEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  async function seedPatientAndCaregiver() {
    const { db } = context;
    const patientId = randomUUID();
    const caregiverId = randomUUID();

    await db.insert(user).values([
      {
        id: patientId,
        email: "patient@example.com",
        name: "John Doe",
        emailVerified: true,
        image: null,
        role: "patient",
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: caregiverId,
        email: "caregiver@example.com",
        name: "Jane Caregiver",
        emailVerified: true,
        image: null,
        role: DEFAULT_CAREGIVER_ROLE,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const relationshipId = randomUUID();
    const now = new Date();

    await db.insert(patientCaregivers).values({
      id: relationshipId,
      patientId,
      caregiverId,
      status: "accepted",
      relationship: "Spouse",
      invitedBy: patientId,
      invitedAt: now,
      acceptedAt: now,
      revokedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    return { patientId, caregiverId };
  }

  describe("prompt templates", () => {
    it("returns patient template", () => {
      const template = getPromptTemplate("patient");

      expect(template.systemPrompt).toContain("compassionate");
      expect(template.systemPrompt).toContain("patient");
      expect(template.welcomeMessage).toContain("Hi there");
    });

    it("returns caregiver template", () => {
      const template = getPromptTemplate(DEFAULT_CAREGIVER_ROLE);

      expect(template.systemPrompt).toContain("support team");
      expect(template.systemPrompt).toContain("monitoring");
      expect(template.welcomeMessage).toContain("support team role");
    });

    it("returns admin template", () => {
      const template = getPromptTemplate("admin");

      expect(template.systemPrompt).toContain("administrator");
      expect(template.systemPrompt).toContain("operations");
    });
  });

  describe("welcome messages", () => {
    it("generates patient welcome message", () => {
      const message = buildRoleAwareWelcomeMessage(
        "patient",
        new Date("2025-01-15"),
      );

      expect(message).toContain("Hi there");
      expect(message).toContain("Jan 15, 2025");
      expect(message).not.toContain("support team");
    });

    it("generates caregiver welcome message with patient name", () => {
      const message = buildRoleAwareWelcomeMessage(
        DEFAULT_CAREGIVER_ROLE,
        new Date("2025-01-15"),
        undefined,
        "John Doe",
      );

      expect(message).toContain("Hello");
      expect(message).toContain("support team role");
      expect(message).toContain("John Doe");
      expect(message).toContain("Jan 15, 2025");
    });
  });

  describe("system prompts", () => {
    it("generates patient system prompt", () => {
      const prompt = buildRoleAwareSystemPrompt("patient");

      expect(prompt).toContain("compassionate");
      expect(prompt).toContain("Never provide medical diagnoses");
    });

    it("generates caregiver system prompt with patient context", () => {
      const prompt = buildRoleAwareSystemPrompt(
        DEFAULT_CAREGIVER_ROLE,
        "John Doe",
        "Spouse",
      );

      expect(prompt).toContain("support team");
      expect(prompt).toContain("John Doe");
      expect(prompt).toContain("Spouse");
      expect(prompt).toContain("granted access");
    });
  });

  describe("prompt suggestions", () => {
    it("provides patient-specific suggestions", () => {
      const suggestions = getRoleAwarePromptSuggestions("patient");

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some((s) => s.title.includes("care plan"))).toBe(true);
      expect(suggestions.some((s) => s.title.includes("appointment"))).toBe(
        true,
      );
    });

    it("provides caregiver-specific suggestions", () => {
      const suggestions = getRoleAwarePromptSuggestions(DEFAULT_CAREGIVER_ROLE);

      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some((s) => s.title.includes("status"))).toBe(true);
      expect(suggestions.some((s) => s.title.includes("medication"))).toBe(
        true,
      );
    });
  });

  describe("session management", () => {
    it("creates patient session with patient session type", async () => {
      const { patientId } = await seedPatientAndCaregiver();

      const session = await createAssistantSessionRecord(patientId, {
        actorRole: "patient",
      });

      expect(session.sessionType).toBe("patient");
      expect(session.patientId).toBe(patientId);
    });

    it("creates caregiver session with careteam session type", async () => {
      const { patientId, caregiverId } = await seedPatientAndCaregiver();

      const session = await createAssistantSessionRecord(patientId, {
        actorId: caregiverId,
        actorRole: "caregiver",
      });

      expect(session.sessionType).toBe("careteam");
      expect(session.patientId).toBe(patientId);
    });

    it("creates separate sessions for patient and caregiver", async () => {
      const { patientId, caregiverId } = await seedPatientAndCaregiver();

      const patientSession = await ensureAssistantSession(patientId, {
        actorRole: "patient",
      });

      const caregiverSession = await ensureAssistantSession(patientId, {
        actorId: caregiverId,
        actorRole: "caregiver",
      });

      expect(patientSession.id).not.toBe(caregiverSession.id);
      expect(patientSession.sessionType).toBe("patient");
      expect(caregiverSession.sessionType).toBe("careteam");
    });

    it("reuses existing patient session", async () => {
      const { patientId } = await seedPatientAndCaregiver();

      const session1 = await ensureAssistantSession(patientId, {
        actorRole: "patient",
      });

      const session2 = await ensureAssistantSession(patientId, {
        actorRole: "patient",
      });

      expect(session1.id).toBe(session2.id);
    });

    it("reuses existing caregiver session", async () => {
      const { patientId, caregiverId } = await seedPatientAndCaregiver();

      const session1 = await ensureAssistantSession(patientId, {
        actorId: caregiverId,
        actorRole: "caregiver",
      });

      const session2 = await ensureAssistantSession(patientId, {
        actorId: caregiverId,
        actorRole: "caregiver",
      });

      expect(session1.id).toBe(session2.id);
    });

    it("includes patient context in caregiver welcome message", async () => {
      const { patientId, caregiverId } = await seedPatientAndCaregiver();
      const { db } = context;

      await createAssistantSessionRecord(patientId, {
        actorId: caregiverId,
        actorRole: "caregiver",
      });

      const welcomeMessage = await db.query.assistantMessages.findFirst({
        where: (messages, { eq, and }) =>
          and(
            eq(messages.patientId, patientId),
            eq(messages.role, "assistant"),
          ),
      });

      expect(welcomeMessage?.content).toContain("John Doe");
      expect(welcomeMessage?.content).toContain("support team");

      const metadata = welcomeMessage?.metadata
        ? JSON.parse(welcomeMessage.metadata)
        : null;
      expect(metadata?.actorRole).toBe("caregiver");
      expect(metadata?.patientName).toBe("John Doe");
      expect(metadata?.caregiverRelationship).toBe("Spouse");
    });

    it("captures the user's language preference in welcome metadata", async () => {
      const { patientId } = await seedPatientAndCaregiver();
      const { db } = context;

      await createAssistantSessionRecord(patientId, {
        language: "es",
      });

      const welcomeMessage = await db.query.assistantMessages.findFirst({
        where: (messages, { eq, and }) =>
          and(
            eq(messages.patientId, patientId),
            eq(messages.role, "assistant"),
          ),
      });

      expect(welcomeMessage?.content).toContain(
        "Por favor responde en español.",
      );
      const metadata = welcomeMessage?.metadata
        ? JSON.parse(welcomeMessage.metadata)
        : null;
      expect(metadata?.language).toBe("es");
    });
  });

  describe("access verification", () => {
    it("verifies caregiver has access to patient", async () => {
      const { patientId, caregiverId } = await seedPatientAndCaregiver();

      const hasAccess = await verifyCaregiverAccess(caregiverId, patientId);

      expect(hasAccess).toBe(true);
    });

    it("denies access for non-existent relationship", async () => {
      const { patientId } = await seedPatientAndCaregiver();
      const randomCaregiverId = randomUUID();

      const hasAccess = await verifyCaregiverAccess(
        randomCaregiverId,
        patientId,
      );

      expect(hasAccess).toBe(false);
    });

    it("denies access for revoked relationship", async () => {
      const { patientId, caregiverId } = await seedPatientAndCaregiver();
      const { db } = context;

      // Revoke the relationship
      await db
        .update(patientCaregivers)
        .set({
          status: "revoked",
          revokedAt: new Date(),
        })
        .where(
          and(
            eq(patientCaregivers.patientId, patientId),
            eq(patientCaregivers.caregiverId, caregiverId),
          ),
        );

      const hasAccess = await verifyCaregiverAccess(caregiverId, patientId);

      expect(hasAccess).toBe(false);
    });
  });
});
const DEFAULT_CAREGIVER_ROLE = CAREGIVER_ROLE_VALUES[0];
