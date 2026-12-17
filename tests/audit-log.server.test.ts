import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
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
  formatResourceType,
  getAuditDescription,
  logDocumentUpload,
  logDocumentView,
  logMessageSent,
  logMessagesRead,
  logPermissionUpdated,
  logSummaryReview,
  logTaskCreated,
  logTaskMoved,
  logTaskUpdated,
  logWorkspaceView,
  parseAuditMetadata,
} from "~/lib/services/audit-log.server";
import { createTestContext } from "./utils/test-env";

describe("audit logging service", () => {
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
    await db.delete(supportAuditEntries).run();
    await db.delete(user).run();
  });

  afterEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  async function seedTestUsers() {
    const { db } = context;
    const patientId = randomUUID();
    const actorId = randomUUID();

    await db.insert(user).values([
      {
        id: patientId,
        email: "patient@example.com",
        name: "Test Patient",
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
        id: actorId,
        email: "caregiver@example.com",
        name: "Test Caregiver",
        emailVerified: true,
        image: null,
        role: "caregiver_support",
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    return { patientId, actorId };
  }

  describe("createAuditEntry", () => {
    it("creates an audit entry with all fields", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const documentId = randomUUID();

      await createAuditEntry({
        actorId,
        patientId,
        action: AUDIT_ACTIONS.VIEWED_DOCUMENT,
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
        resourceId: documentId,
        metadata: {
          documentTitle: "Test Document",
          userAgent: "Mozilla/5.0",
        },
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.actorId).toBe(actorId);
      expect(entries[0]?.patientId).toBe(patientId);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.VIEWED_DOCUMENT);
      expect(entries[0]?.resourceType).toBe(AUDIT_RESOURCE_TYPES.DOCUMENT);
      expect(entries[0]?.resourceId).toBe(documentId);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.documentTitle).toBe("Test Document");
      expect(metadata?.userAgent).toBe("Mozilla/5.0");
    });

    it("creates an audit entry without metadata", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();

      await createAuditEntry({
        actorId,
        patientId,
        action: AUDIT_ACTIONS.VIEWED_SUMMARY,
        resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.metadata).toBeNull();
    });

    it("creates an audit entry without resourceId", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();

      await createAuditEntry({
        actorId,
        patientId,
        action: AUDIT_ACTIONS.VIEWED_DOCUMENTS,
        resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.resourceId).toBeNull();
    });
  });

  describe("createAuditEntries (batch)", () => {
    it("creates multiple audit entries in batch", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();

      await createAuditEntries([
        {
          actorId,
          patientId,
          action: AUDIT_ACTIONS.VIEWED_SUMMARY,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
        },
        {
          actorId,
          patientId,
          action: AUDIT_ACTIONS.VIEWED_DOCUMENTS,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
        },
        {
          actorId,
          patientId,
          action: AUDIT_ACTIONS.VIEWED_MESSAGES,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
        },
      ]);

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(3);
    });

    it("handles empty array gracefully", async () => {
      await createAuditEntries([]);
      // Should not throw
    });
  });

  describe("helper functions", () => {
    it("logWorkspaceView creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();

      await logWorkspaceView({
        actorId,
        patientId,
        tab: "documents",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.VIEWED_DOCUMENTS);
    });

    it("logDocumentView creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const documentId = randomUUID();

      await logDocumentView({
        actorId,
        patientId,
        documentId,
        documentTitle: "Test Report",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.VIEWED_DOCUMENT);
      expect(entries[0]?.resourceId).toBe(documentId);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.documentTitle).toBe("Test Report");
    });

    it("logDocumentUpload creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const documentId = randomUUID();

      await logDocumentUpload({
        actorId,
        patientId,
        documentId,
        documentTitle: "Lab Results",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.UPLOADED_DOCUMENT);
    });

    it("does not render ready or summary-review events as fact verification", () => {
      expect(
        getAuditDescription(
          AUDIT_ACTIONS.MARKED_DOCUMENT_READY,
          "document",
          null,
        ),
      ).toBe("Document marked as ready.");
      expect(
        getAuditDescription(AUDIT_ACTIONS.REVIEWED_SUMMARY, "document", null),
      ).toBe("Summary reviewed");
      expect(
        getAuditDescription(AUDIT_ACTIONS.APPROVED_EXTRACTION, "document", {
          newStatus: "ready",
        }),
      ).toBe("Document marked as ready.");
    });
    it("logSummaryReview creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const documentId = randomUUID();

      await logSummaryReview({
        actorId,
        patientId,
        documentId,
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.REVIEWED_SUMMARY);
    });

    it("logMessageSent creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const messageId = randomUUID();
      const threadId = randomUUID();

      await logMessageSent({
        actorId,
        patientId,
        messageId,
        threadId,
        messagePreview: "Hello, how are you?",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.SENT_MESSAGE);
      expect(entries[0]?.resourceId).toBe(messageId);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.threadId).toBe(threadId);
      expect(metadata?.messagePreview).toBe("Hello, how are you?");
    });

    it("logMessagesRead creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const threadId = randomUUID();

      await logMessagesRead({
        actorId,
        patientId,
        threadId,
        messageCount: 5,
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.MARKED_MESSAGES_READ);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.messageCount).toBe(5);
    });

    it("logTaskCreated creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const taskId = randomUUID();

      await logTaskCreated({
        actorId,
        patientId,
        taskId,
        taskTitle: "Schedule appointment",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.CREATED_TASK);
      expect(entries[0]?.resourceId).toBe(taskId);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.taskTitle).toBe("Schedule appointment");
    });

    it("logTaskUpdated creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const taskId = randomUUID();

      await logTaskUpdated({
        actorId,
        patientId,
        taskId,
        taskTitle: "Lab work",
        fieldChanged: "priority",
        oldValue: "normal",
        newValue: "high",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.UPDATED_TASK);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.fieldChanged).toBe("priority");
      expect(metadata?.oldValue).toBe("normal");
      expect(metadata?.newValue).toBe("high");
    });

    it("logTaskMoved creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const taskId = randomUUID();

      await logTaskMoved({
        actorId,
        patientId,
        taskId,
        taskTitle: "Review results",
        fromColumn: "todo",
        toColumn: "in_progress",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.MOVED_TASK);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.fromColumn).toBe("todo");
      expect(metadata?.toColumn).toBe("in_progress");
    });

    it("logPermissionUpdated creates correct audit entry", async () => {
      const { db } = context;
      const { patientId, actorId } = await seedTestUsers();
      const relationshipId = randomUUID();

      await logPermissionUpdated({
        actorId,
        patientId,
        relationshipId,
        previousLevel: "view",
        newLevel: "manage",
      });

      const entries = await db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId))
        .all();

      expect(entries).toHaveLength(1);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.UPDATED_PERMISSIONS);

      const metadata = parseAuditMetadata(entries[0]?.metadata ?? null);
      expect(metadata?.previousLevel).toBe("view");
      expect(metadata?.newLevel).toBe("manage");
    });
  });

  describe("formatting functions", () => {
    it("formatAuditAction formats action names correctly", () => {
      expect(formatAuditAction("viewed_document")).toBe("Viewed Document");
      expect(formatAuditAction("sent_message")).toBe("Sent Message");
      expect(formatAuditAction("updated_permissions")).toBe(
        "Updated Permissions",
      );
    });

    it("formatResourceType formats resource types correctly", () => {
      expect(formatResourceType("patient_workspace")).toBe("Patient Workspace");
      expect(formatResourceType("message_thread")).toBe("Message Thread");
    });

    it("getAuditDescription returns human-readable descriptions", () => {
      // Workspace views
      expect(
        getAuditDescription(AUDIT_ACTIONS.VIEWED_SUMMARY, "workspace", null),
      ).toBe("Viewed patient summary");

      // Document with title
      expect(
        getAuditDescription(AUDIT_ACTIONS.VIEWED_DOCUMENT, "document", {
          documentTitle: "Lab Results",
        }),
      ).toBe("Viewed document: Lab Results");

      // Document without title
      expect(
        getAuditDescription(AUDIT_ACTIONS.VIEWED_DOCUMENT, "document", null),
      ).toBe("Viewed document");

      // Message with count
      expect(
        getAuditDescription(AUDIT_ACTIONS.MARKED_MESSAGES_READ, "message", {
          messageCount: 3,
        }),
      ).toBe("Marked 3 messages as read");

      // Task move
      expect(
        getAuditDescription(AUDIT_ACTIONS.MOVED_TASK, "task", {
          taskTitle: "Review labs",
          fromColumn: "todo",
          toColumn: "done",
        }),
      ).toBe('Moved task "Review labs" from todo to done');

      // Permission change
      expect(
        getAuditDescription(AUDIT_ACTIONS.UPDATED_PERMISSIONS, "access", {
          previousLevel: "view",
          newLevel: "manage",
        }),
      ).toBe("Changed access from view to manage");
    });
  });

  describe("metadata parsing", () => {
    it("parses valid JSON metadata", () => {
      const metadata = parseAuditMetadata(
        JSON.stringify({ key: "value", count: 5 }),
      );
      expect(metadata).toEqual({ key: "value", count: 5 });
    });

    it("returns null for invalid JSON", () => {
      const metadata = parseAuditMetadata("not valid json");
      expect(metadata).toBeNull();
    });

    it("returns null for null input", () => {
      const metadata = parseAuditMetadata(null);
      expect(metadata).toBeNull();
    });

    it("returns null for undefined input", () => {
      const metadata = parseAuditMetadata(undefined);
      expect(metadata).toBeNull();
    });
  });
});

// Add import for eq
import { eq } from "drizzle-orm";
