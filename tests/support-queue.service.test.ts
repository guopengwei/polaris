import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  clinicalReviewTasks,
  deepSearchReports,
  patientAttentionEvents,
  patientCaregivers,
  patientProfiles,
  todo,
  user,
} from "~/lib/database/schema";
import {
  getCaregiverPatients,
  getUpcomingCaregiverTasks,
} from "~/lib/services/caregiver-access.server";
import { getReportIndex } from "~/lib/services/report-index.server";
import { getSupportQueue } from "~/lib/services/support-queue.server";
import { readSupportQueueStreamState } from "~/lib/services/support-queue-stream.server";
import { createTestContext } from "./utils/test-env";

describe("Support Queue Service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const caregiverId = "caregiver-test-123";
  const patientId1 = "patient-test-123";
  const patientId2 = "patient-test-456";

  beforeAll(async () => {
    context = await createTestContext({ maxBoundParameters: 100 });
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
        id: caregiverId,
        name: "Test Caregiver",
        email: "caregiver@test.com",
        emailVerified: false,
        role: "caregiver_support",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: patientId1,
        name: "Patient One",
        email: "patient1@test.com",
        emailVerified: false,
        role: "patient",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: patientId2,
        name: "Patient Two",
        email: "patient2@test.com",
        emailVerified: false,
        role: "patient",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    // Create caregiver relationships
    await context.db.insert(patientCaregivers).values([
      {
        id: "rel-1",
        patientId: patientId1,
        caregiverId,
        status: "accepted",
        role: "view",
        accessLevel: "view",
        invitedAt: new Date(),
        acceptedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "rel-2",
        patientId: patientId2,
        caregiverId,
        status: "accepted",
        role: "manage",
        accessLevel: "edit",
        invitedAt: new Date(),
        acceptedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    // Create patient profiles
    await context.db.insert(patientProfiles).values([
      {
        patientId: patientId1,
        primaryDiagnosis: "Lung Cancer",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        patientId: patientId2,
        primaryDiagnosis: "Breast Cancer",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    // Create attention events
    await context.db.insert(patientAttentionEvents).values([
      {
        id: "event-1",
        patientId: patientId1,
        reason: "unread_message",
        severity: "high",
        status: "open",
        detectedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "event-2",
        patientId: patientId2,
        reason: "new_document",
        severity: "medium",
        status: "open",
        detectedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  });

  afterEach(async () => {
    // Clean up test data
    await context.db
      .delete(patientAttentionEvents)
      .where(eq(patientAttentionEvents.patientId, patientId1));
    await context.db
      .delete(patientAttentionEvents)
      .where(eq(patientAttentionEvents.patientId, patientId2));
    await context.db
      .delete(patientCaregivers)
      .where(eq(patientCaregivers.caregiverId, caregiverId));
    await context.db
      .delete(patientProfiles)
      .where(eq(patientProfiles.patientId, patientId1));
    await context.db
      .delete(patientProfiles)
      .where(eq(patientProfiles.patientId, patientId2));
    await context.db.delete(user).where(eq(user.id, caregiverId));
    await context.db.delete(user).where(eq(user.id, patientId1));
    await context.db.delete(user).where(eq(user.id, patientId2));
  });

  describe("getSupportQueue", () => {
    it("observes a failed and recovered PDF and preserves a review's detection time", async () => {
      const then = new Date("2025-01-02T00:00:00Z");
      await context.db.insert(clinicalReviewTasks).values({
        id: "scoped-review",
        patientId: patientId2,
        kind: "missing_condition_evidence",
        inputFingerprint: "queue-review",
        policyVersion: "1",
        createdAt: then,
        updatedAt: then,
      });
      // Remove the ordinary event so this patient's only signal is the older review.
      await context.db
        .delete(patientAttentionEvents)
        .where(eq(patientAttentionEvents.id, "event-2"));
      try {
        const before = await readSupportQueueStreamState(caregiverId);
        const first = await getSupportQueue({ caregiverId });
        expect(
          first.items.find((row) => row.patientId === patientId2)?.attention
            .detectedAt,
        ).toBe(then.toISOString());
        expect((await getSupportQueue({ caregiverId })).items).toEqual(
          first.items,
        );
        await context.db.insert(deepSearchReports).values({
          id: "queue-pdf",
          patientId: patientId2,
          userQuery: "test",
          status: "completed",
          pdfKey: "failed",
          createdAt: then,
          updatedAt: then,
          completedAt: then,
        });
        const failed = await readSupportQueueStreamState(caregiverId);
        expect(failed.cursor).not.toBe(before.cursor);
        expect(
          (await getSupportQueue({ caregiverId })).items.find(
            (row) => row.patientId === patientId2,
          )?.actionCounts,
        ).toMatchObject({ input: 1, service: 1, total: 2 });
        await context.db
          .update(deepSearchReports)
          .set({ pdfKey: "recovered.pdf" })
          .where(eq(deepSearchReports.id, "queue-pdf"));
        expect(
          (await readSupportQueueStreamState(caregiverId)).cursor,
        ).not.toBe(failed.cursor);
        expect(
          (await getSupportQueue({ caregiverId })).items.find(
            (row) => row.patientId === patientId2,
          )?.actionCounts,
        ).toMatchObject({ input: 1, service: 0, total: 1 });
      } finally {
        await context.db
          .delete(deepSearchReports)
          .where(eq(deepSearchReports.id, "queue-pdf"));
        await context.db
          .delete(clinicalReviewTasks)
          .where(eq(clinicalReviewTasks.id, "scoped-review"));
      }
    });

    it("keeps Queue queries bounded and pages report metadata for a panel over D1's bind limit", async () => {
      const now = new Date();
      const sizes = [2, 25, 101];
      const statements: number[] = [];
      const ids = [patientId1, patientId2];
      const prepare = vi.spyOn(context.env.DB, "prepare");
      try {
        for (const size of sizes) {
          while (ids.length < size) {
            const id = `panel-${ids.length}`;
            await context.db.insert(user).values({
              id,
              name: id,
              email: `${id}@example.test`,
              emailVerified: true,
              role: "patient",
              createdAt: now,
              updatedAt: now,
            });
            await context.db.insert(patientCaregivers).values({
              id: `rel-${id}`,
              patientId: id,
              caregiverId,
              status: "accepted",
              role: "view",
              createdAt: now,
              updatedAt: now,
              invitedAt: now,
            });
            await context.db.insert(patientAttentionEvents).values({
              id: `attention-${id}`,
              patientId: id,
              reason: "new_document",
              status: "open",
              detectedAt: now,
              createdAt: now,
              updatedAt: now,
            });
            ids.push(id);
          }
          prepare.mockClear();
          const queue = await getSupportQueue({ caregiverId, pageSize: 7 });
          statements.push(prepare.mock.calls.length);
          expect(queue.total).toBe(size);
          expect(queue.items).toHaveLength(Math.min(7, size));
        }
        expect(new Set(statements).size).toBe(1);
        expect(await getCaregiverPatients(caregiverId)).toHaveLength(101);
        await context.db.insert(todo).values({
          id: "overview-task",
          title: "Review",
          userId: patientId1,
          patientId: patientId1,
          createdBy: patientId1,
          createdAt: now,
          updatedAt: now,
        });
        prepare.mockClear();
        expect(await getUpcomingCaregiverTasks(caregiverId)).toMatchObject([
          { id: "overview-task", patientId: patientId1 },
        ]);
        expect(prepare).toHaveBeenCalledTimes(1);
        expect(
          (await getReportIndex({ scope: "support", patientIds: ids })).total,
        ).toBe(0);
      } finally {
        prepare.mockRestore();
        for (const id of ids.slice(2))
          await context.db.delete(user).where(eq(user.id, id));
      }
    });
    it("should return all patients with attention events", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "all",
        page: 1,
        pageSize: 25,
      });

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.activeFilter).toBe("all");
    });

    it("should filter by unread messages", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "unread",
        page: 1,
        pageSize: 25,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.attention.primaryReason).toBe("unread_message");
    });

    it("should filter by high priority", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "high",
        page: 1,
        pageSize: 25,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.attention.severity).toBe("high");
    });

    it("should search by patient name", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "all",
        search: "Patient One",
        page: 1,
        pageSize: 25,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.displayName).toBe("Patient One");
    });

    it("should paginate results", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "all",
        page: 1,
        pageSize: 1,
      });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(1);
    });

    it("should include patient diagnosis", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "all",
        page: 1,
        pageSize: 25,
      });

      const patient1 = result.items.find(
        (item) => item.patientId === patientId1,
      );
      expect(patient1?.diagnosis).toBe("Lung Cancer");
    });

    it("should return available filters", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "all",
        page: 1,
        pageSize: 25,
      });

      expect(result.filters).toBeDefined();
      expect(result.filters.length).toBeGreaterThan(0);
      expect(result.filters).toContainEqual(
        expect.objectContaining({ value: "all" }),
      );
      expect(result.filters).toContainEqual(
        expect.objectContaining({ value: "unread" }),
      );
      expect(result.filters).toContainEqual(
        expect.objectContaining({ value: "high" }),
      );
    });

    it("sorts the complete filtered queue before pagination", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "all",
        sort: "name",
        page: 2,
        pageSize: 1,
      });

      expect(result.items.map((item) => item.displayName)).toEqual([
        "Patient Two",
      ]);
      expect(result.sort).toBe("name");
    });

    it("returns global metrics independently of the selected page", async () => {
      const result = await getSupportQueue({
        caregiverId,
        filter: "all",
        page: 1,
        pageSize: 1,
      });

      expect(result.items).toHaveLength(1);
      expect(result.metrics).toEqual({
        total: 2,
        highPriority: 1,
        unreadMessages: 1,
        pendingInvites: 0,
      });
    });
  });
});
