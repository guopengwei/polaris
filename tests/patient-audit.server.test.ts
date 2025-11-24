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
} from "~/lib/services/audit-log.server";
import {
  getPatientActivityStats,
  getPatientAuditEntries,
  getPatientAuditResourceTypes,
} from "~/lib/services/patient-audit.server";
import { createTestContext } from "./utils/test-env";

describe("patient audit service", () => {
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
    const caregiver1Id = randomUUID();
    const caregiver2Id = randomUUID();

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
        id: caregiver1Id,
        email: "caregiver1@example.com",
        name: "Test Caregiver 1",
        emailVerified: true,
        image: null,
        role: "caregiver_support",
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: caregiver2Id,
        email: "caregiver2@example.com",
        name: "Test Caregiver 2",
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

    return { patientId, caregiver1Id, caregiver2Id };
  }

  async function seedAuditEntries(
    patientId: string,
    actorId: string,
    count: number,
    options: {
      resourceType?: string;
      action?: string;
      offsetHours?: number;
    } = {},
  ) {
    const { db } = context;
    const {
      resourceType = AUDIT_RESOURCE_TYPES.DOCUMENT,
      action = AUDIT_ACTIONS.VIEWED_DOCUMENT,
      offsetHours = 0,
    } = options;

    const entries = Array.from({ length: count }, (_, i) => ({
      id: randomUUID(),
      actorId,
      patientId,
      action,
      resourceType,
      resourceId: randomUUID(),
      metadata: JSON.stringify({ index: i }),
      createdAt: new Date(Date.now() - offsetHours * 60 * 60 * 1000),
    }));

    await db.insert(supportAuditEntries).values(entries);
  }

  describe("getPatientAuditEntries", () => {
    it("retrieves audit entries for a patient", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();
      await seedAuditEntries(patientId, caregiver1Id, 5);

      const entries = await getPatientAuditEntries(patientId);

      expect(entries).toHaveLength(5);
      entries.forEach((entry) => {
        expect(entry.actorName).toBe("Test Caregiver 1");
        expect(entry.actorRole).toBe("caregiver_support");
      });
    });

    it("filters by timeframe - 24h", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();

      // 3 entries within 24h
      await seedAuditEntries(patientId, caregiver1Id, 3, { offsetHours: 12 });
      // 2 entries older than 24h
      await seedAuditEntries(patientId, caregiver1Id, 2, { offsetHours: 48 });

      const entries = await getPatientAuditEntries(patientId, {
        timeframe: "24h",
      });

      expect(entries).toHaveLength(3);
    });

    it("filters by timeframe - 7d", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();

      // 4 entries within 7 days
      await seedAuditEntries(patientId, caregiver1Id, 4, { offsetHours: 72 });
      // 2 entries older than 7 days
      await seedAuditEntries(patientId, caregiver1Id, 2, {
        offsetHours: 8 * 24,
      });

      const entries = await getPatientAuditEntries(patientId, {
        timeframe: "7d",
      });

      expect(entries).toHaveLength(4);
    });

    it("filters by timeframe - 30d", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();

      // 5 entries within 30 days
      await seedAuditEntries(patientId, caregiver1Id, 5, {
        offsetHours: 20 * 24,
      });
      // 3 entries older than 30 days
      await seedAuditEntries(patientId, caregiver1Id, 3, {
        offsetHours: 35 * 24,
      });

      const entries = await getPatientAuditEntries(patientId, {
        timeframe: "30d",
      });

      expect(entries).toHaveLength(5);
    });

    it("filters by resource type", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();

      await seedAuditEntries(patientId, caregiver1Id, 3, {
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
      });
      await seedAuditEntries(patientId, caregiver1Id, 2, {
        resourceType: AUDIT_RESOURCE_TYPES.MESSAGE,
      });

      const entries = await getPatientAuditEntries(patientId, {
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
      });

      expect(entries).toHaveLength(3);
      entries.forEach((entry) => {
        expect(entry.resourceType).toBe(AUDIT_RESOURCE_TYPES.DOCUMENT);
      });
    });

    it("respects limit parameter", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();
      await seedAuditEntries(patientId, caregiver1Id, 100);

      const entries = await getPatientAuditEntries(patientId, { limit: 10 });

      expect(entries).toHaveLength(10);
    });

    it("returns entries in reverse chronological order", async () => {
      const { db } = context;
      const { patientId, caregiver1Id } = await seedTestUsers();

      // Create entries with specific timestamps
      const now = Date.now();
      await db.insert(supportAuditEntries).values([
        {
          id: randomUUID(),
          actorId: caregiver1Id,
          patientId,
          action: AUDIT_ACTIONS.VIEWED_SUMMARY,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
          resourceId: null,
          metadata: null,
          createdAt: new Date(now - 3000),
        },
        {
          id: randomUUID(),
          actorId: caregiver1Id,
          patientId,
          action: AUDIT_ACTIONS.VIEWED_DOCUMENTS,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
          resourceId: null,
          metadata: null,
          createdAt: new Date(now - 1000),
        },
        {
          id: randomUUID(),
          actorId: caregiver1Id,
          patientId,
          action: AUDIT_ACTIONS.VIEWED_MESSAGES,
          resourceType: AUDIT_RESOURCE_TYPES.PATIENT_WORKSPACE,
          resourceId: null,
          metadata: null,
          createdAt: new Date(now - 2000),
        },
      ]);

      const entries = await getPatientAuditEntries(patientId);

      expect(entries).toHaveLength(3);
      expect(entries[0]?.action).toBe(AUDIT_ACTIONS.VIEWED_DOCUMENTS);
      expect(entries[1]?.action).toBe(AUDIT_ACTIONS.VIEWED_MESSAGES);
      expect(entries[2]?.action).toBe(AUDIT_ACTIONS.VIEWED_SUMMARY);
    });

    it("includes human-readable descriptions", async () => {
      const { db } = context;
      const { patientId, caregiver1Id } = await seedTestUsers();

      await db.insert(supportAuditEntries).values({
        id: randomUUID(),
        actorId: caregiver1Id,
        patientId,
        action: AUDIT_ACTIONS.VIEWED_DOCUMENT,
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
        resourceId: randomUUID(),
        metadata: JSON.stringify({ documentTitle: "Lab Results" }),
        createdAt: new Date(),
      });

      const entries = await getPatientAuditEntries(patientId);

      expect(entries).toHaveLength(1);
      expect(entries[0]?.description).toBe("Viewed document: Lab Results");
    });

    it("handles entries from multiple caregivers", async () => {
      const { patientId, caregiver1Id, caregiver2Id } = await seedTestUsers();

      await seedAuditEntries(patientId, caregiver1Id, 3);
      await seedAuditEntries(patientId, caregiver2Id, 2);

      const entries = await getPatientAuditEntries(patientId);

      expect(entries).toHaveLength(5);

      const caregiver1Entries = entries.filter(
        (e) => e.actorName === "Test Caregiver 1",
      );
      const caregiver2Entries = entries.filter(
        (e) => e.actorName === "Test Caregiver 2",
      );

      expect(caregiver1Entries).toHaveLength(3);
      expect(caregiver2Entries).toHaveLength(2);
    });
  });

  describe("getPatientAuditResourceTypes", () => {
    it("returns unique resource types for a patient", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();

      await seedAuditEntries(patientId, caregiver1Id, 2, {
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
      });
      await seedAuditEntries(patientId, caregiver1Id, 2, {
        resourceType: AUDIT_RESOURCE_TYPES.MESSAGE,
      });
      await seedAuditEntries(patientId, caregiver1Id, 2, {
        resourceType: AUDIT_RESOURCE_TYPES.TASK,
      });

      const types = await getPatientAuditResourceTypes(patientId);

      expect(types).toHaveLength(3);
      expect(types).toContain(AUDIT_RESOURCE_TYPES.DOCUMENT);
      expect(types).toContain(AUDIT_RESOURCE_TYPES.MESSAGE);
      expect(types).toContain(AUDIT_RESOURCE_TYPES.TASK);
    });

    it("returns empty array for patient with no audit entries", async () => {
      const { patientId } = await seedTestUsers();

      const types = await getPatientAuditResourceTypes(patientId);

      expect(types).toEqual([]);
    });

    it("returns sorted resource types", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();

      await seedAuditEntries(patientId, caregiver1Id, 1, {
        resourceType: AUDIT_RESOURCE_TYPES.TASK,
      });
      await seedAuditEntries(patientId, caregiver1Id, 1, {
        resourceType: AUDIT_RESOURCE_TYPES.DOCUMENT,
      });
      await seedAuditEntries(patientId, caregiver1Id, 1, {
        resourceType: AUDIT_RESOURCE_TYPES.MESSAGE,
      });

      const types = await getPatientAuditResourceTypes(patientId);

      expect(types[0]).toBe(AUDIT_RESOURCE_TYPES.DOCUMENT);
      expect(types[1]).toBe(AUDIT_RESOURCE_TYPES.MESSAGE);
      expect(types[2]).toBe(AUDIT_RESOURCE_TYPES.TASK);
    });
  });

  describe("getPatientActivityStats", () => {
    it("returns activity stats for different timeframes", async () => {
      const { patientId, caregiver1Id } = await seedTestUsers();

      // 2 entries within last 24h
      await seedAuditEntries(patientId, caregiver1Id, 2, { offsetHours: 12 });

      // 3 entries within last 7d (but not 24h)
      await seedAuditEntries(patientId, caregiver1Id, 3, { offsetHours: 72 });

      // 4 entries within last 30d (but not 7d)
      await seedAuditEntries(patientId, caregiver1Id, 4, {
        offsetHours: 10 * 24,
      });

      // 5 entries older than 30d
      await seedAuditEntries(patientId, caregiver1Id, 5, {
        offsetHours: 35 * 24,
      });

      const stats = await getPatientActivityStats(patientId);

      expect(stats.last24Hours).toBe(2);
      expect(stats.last7Days).toBe(5); // 2 + 3
      expect(stats.last30Days).toBe(9); // 2 + 3 + 4
      expect(stats.total).toBe(14); // 2 + 3 + 4 + 5
    });

    it("returns zero counts for patient with no activity", async () => {
      const { patientId } = await seedTestUsers();

      const stats = await getPatientActivityStats(patientId);

      expect(stats.last24Hours).toBe(0);
      expect(stats.last7Days).toBe(0);
      expect(stats.last30Days).toBe(0);
      expect(stats.total).toBe(0);
    });
  });
});
