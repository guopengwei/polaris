import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  patientContextSnapshots,
  patientSelfReports,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("patient dashboard self-report snapshot refresh", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let createSelfReportEntry: typeof import("~/lib/services/patient-dashboard.server").createSelfReportEntry;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/patient-dashboard.server");
    createSelfReportEntry = module.createSelfReportEntry;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  it("refreshes patient context snapshot when creating a self-report", async () => {
    const patientId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      name: "Snapshot Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    const entry = await createSelfReportEntry({
      patientId,
      category: "symptom",
      recordedAt: new Date("2026-02-18T00:00:00.000Z"),
      symptom: "Fatigue",
      severity: "moderate",
      notes: "Energy has been low for three days",
    });

    const [savedReport] = await context.db
      .select()
      .from(patientSelfReports)
      .where(eq(patientSelfReports.id, entry.id))
      .limit(1);
    expect(savedReport?.patientId).toBe(patientId);

    const snapshots = await context.db
      .select()
      .from(patientContextSnapshots)
      .where(eq(patientContextSnapshots.patientId, patientId));

    expect(snapshots.length).toBeGreaterThan(0);
    expect(snapshots[0]?.summary).toContain("## Self Reports");
    expect(snapshots[0]?.summary).toContain("Fatigue");
  });

  it("records one urgent report and one safety audit for the actual reporting actor", async () => {
    const patientId = randomUUID();
    const actorId = randomUUID();
    const now = new Date();
    for (const [id, role] of [
      [patientId, "patient"],
      [actorId, "caregiver_support"],
    ] as const) {
      await context.db.insert(user).values({
        id,
        role,
        name: "Synthetic self-report fixture",
        email: `${id}@example.test`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
    }
    const entry = await createSelfReportEntry({
      patientId,
      actorId,
      category: "symptom",
      recordedAt: now,
      symptom: "Synthetic symptom",
      severity: "critical",
      notes: null,
    });
    expect(entry.acuteRisk?.category).toBe("reported_critical_severity");
    const reports = await context.db
      .select()
      .from(patientSelfReports)
      .where(eq(patientSelfReports.patientId, patientId));
    expect(reports).toHaveLength(1);
    const events = await context.db
      .select()
      .from(supportAuditEntries)
      .where(eq(supportAuditEntries.resourceId, entry.id));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      actorId,
      patientId,
      action: "acute_risk_detected",
    });
    expect(events[0]?.metadata).not.toContain("Synthetic symptom");
  });
});
