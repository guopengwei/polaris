import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { supportAuditEntries, user } from "~/lib/database/schema";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntries,
  createAuditEntry,
  formatAuditAction,
  getAuditDescription,
  logDocumentView,
  logMessageSent,
  logPermissionUpdated,
  logTaskCreated,
  logWorkspaceView,
} from "~/lib/services/audit-log.server";
import { createTestContext } from "./utils/test-env";

describe("Audit Log Service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const testActorId = "actor-123";
  const testPatientId = "patient-123";

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    // Create test users
    await context.db.insert(user).values([
      {
        id: testActorId,
        name: "Test Actor",
        email: "actor@test.com",
        emailVerified: false,
        role: "caregiver_support",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: testPatientId,
        name: "Test Patient",
        email: "patient@test.com",
        emailVerified: false,
        role: "patient",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  });

  afterEach(async () => {
    // Clean up test audit entries
    await context.db
      .delete(supportAuditEntries)
      .where(eq(supportAuditEntries.patientId, testPatientId));

    // Clean up test users
    await context.db.delete(user).where(eq(user.id, testActorId));
    await context.db.delete(user).where(eq(user.id, testPatientId));
  });

  describe("createAuditEntry", () => {
    it("should create a basic audit entry", async () => {
      await createAuditEntry({
        actorId: testActorId,
        patientId: testPatientId,
        action: AUDIT_ACTIONS.VIEWED_WORKSPACE,
        resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
      });

      const entries = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(entries).toHaveLength(1);
      expect(entries[0]?.actorId).toBe(testActorId);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.VIEWED_WORKSPACE);
    });

    it("should create audit entry with metadata", async () => {
      const metadata = {
        documentTitle: "Test Document",
        userAgent: "Mozilla/5.0",
      };

      await createAuditEntry({
        actorId: testActorId,
        patientId: testPatientId,
        action: AUDIT_ACTIONS.VIEWED_DOCUMENT,
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
        resourceId: "doc-123",
        metadata,
      });

      const entries = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(entries).toHaveLength(1);
      expect(entries[0]?.resourceId).toBe("doc-123");
      expect(JSON.parse(entries[0]?.metadata ?? "{}")).toEqual(metadata);
    });
  });

  describe("createAuditEntries (batch)", () => {
    it("should create multiple audit entries", async () => {
      const entries = [
        {
          actorId: testActorId,
          patientId: testPatientId,
          action: AUDIT_ACTIONS.VIEWED_DOCUMENTS,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
        },
        {
          actorId: testActorId,
          patientId: testPatientId,
          action: AUDIT_ACTIONS.VIEWED_MESSAGES,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
        },
      ];

      await createAuditEntries(entries);

      const result = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(result).toHaveLength(2);
    });

    it("should handle empty array gracefully", async () => {
      await expect(createAuditEntries([])).resolves.not.toThrow();
    });
  });

  describe("Helper functions", () => {
    it("logWorkspaceView should create audit entry", async () => {
      await logWorkspaceView({
        actorId: testActorId,
        patientId: testPatientId,
        tab: "summary",
      });

      const entries = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.VIEWED_SUMMARY);
    });

    it("logDocumentView should create audit entry with title", async () => {
      await logDocumentView({
        actorId: testActorId,
        patientId: testPatientId,
        documentId: "doc-123",
        documentTitle: "Lab Results",
      });

      const entries = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.VIEWED_DOCUMENT);
      expect(entries[0]?.resourceId).toBe("doc-123");
      const metadata = JSON.parse(entries[0]?.metadata ?? "{}");
      expect(metadata.documentTitle).toBe("Lab Results");
    });

    it("logMessageSent should create audit entry", async () => {
      await logMessageSent({
        actorId: testActorId,
        patientId: testPatientId,
        messageId: "msg-123",
        threadId: "thread-123",
        messagePreview: "Test message",
      });

      const entries = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.SENT_MESSAGE);
    });

    it("logTaskCreated should create audit entry", async () => {
      await logTaskCreated({
        actorId: testActorId,
        patientId: testPatientId,
        taskId: "task-123",
        taskTitle: "Follow up appointment",
      });

      const entries = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.CREATED_TASK);
    });

    it("logPermissionUpdated should create audit entry", async () => {
      await logPermissionUpdated({
        actorId: testActorId,
        patientId: testPatientId,
        relationshipId: "rel-123",
        previousLevel: "view",
        newLevel: "manage",
      });

      const entries = await context.db.query.supportAuditEntries.findMany({
        where: eq(supportAuditEntries.patientId, testPatientId),
      });

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.UPDATED_PERMISSIONS);
      const metadata = JSON.parse(entries[0]?.metadata ?? "{}");
      expect(metadata.previousLevel).toBe("view");
      expect(metadata.newLevel).toBe("manage");
    });
  });

  describe("Formatting functions", () => {
    it("formatAuditAction should format action names", () => {
      expect(formatAuditAction("viewed_document")).toBe("Viewed Document");
      expect(formatAuditAction("sent_message")).toBe("Sent Message");
      expect(formatAuditAction("created_task")).toBe("Created Task");
    });

    it("getAuditDescription should provide human-readable descriptions", () => {
      expect(
        getAuditDescription(AUDIT_ACTIONS.VIEWED_WORKSPACE, "", null),
      ).toBe("Viewed patient workspace");

      expect(
        getAuditDescription(
          AUDIT_ACTIONS.VIEWED_DOCUMENT,
          AUDIT_RESOURCE_TYPES.DOCUMENT,
          { documentTitle: "Lab Results" },
        ),
      ).toBe("Viewed document: Lab Results");

      expect(
        getAuditDescription(
          AUDIT_ACTIONS.UPDATED_PERMISSIONS,
          AUDIT_RESOURCE_TYPES.CAREGIVER_ACCESS,
          { previousLevel: "view", newLevel: "manage" },
        ),
      ).toBe("Changed access from view to manage");
    });
  });
});
