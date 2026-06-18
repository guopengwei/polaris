import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  biomarkerResults,
  patientContextSnapshots,
  timelineEvents,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("patient dashboard date provenance", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getPatientLabResults: typeof import("~/lib/services/patient-dashboard.server").getPatientLabResults;
  let getPatientTimeline: typeof import("~/lib/services/patient-dashboard.server").getPatientTimeline;
  let ensureLatestSnapshot: typeof import("~/lib/services/patient-context.server").ensureLatestSnapshot;

  const patientId = randomUUID();
  const now = new Date("2026-03-09T12:00:00.000Z");

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;

    const dashboardModule = await import(
      "~/lib/services/patient-dashboard.server"
    );
    const contextModule = await import("~/lib/services/patient-context.server");
    getPatientLabResults = dashboardModule.getPatientLabResults;
    getPatientTimeline = dashboardModule.getPatientTimeline;
    ensureLatestSnapshot = contextModule.ensureLatestSnapshot;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(biomarkerResults).run();
    await context.db.delete(timelineEvents).run();
    await context.db.delete(user).run();

    await context.db.insert(user).values({
      id: patientId,
      name: "Date Provenance Patient",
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
  });

  it("returns low-confidence timeline dates with honest display metadata", async () => {
    await context.db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId,
      documentId: null,
      sourceJobId: null,
      eventType: "test",
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "No body date; using upload date.",
      title: "CBC reviewed",
      description: "Uploaded report had no observed date.",
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    const rows = await getPatientTimeline(patientId, { limit: 10 });

    expect(rows[0]).toMatchObject({
      dateConfidence: "low",
      dateSource: "upload_date",
      dateNote: "No body date; using upload date.",
      dateLabel: "Date unknown",
      dateDetail: "Uploaded 2026-03-09",
      eventDate: "2026-03-09",
    });
  });

  it("returns low-confidence lab dates with honest display metadata", async () => {
    await context.db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId,
      documentId: null,
      sourceJobId: null,
      biomarker: "HEMOGLOBIN",
      resultType: "numeric",
      value: 12.4,
      stringValue: null,
      unit: "g/dL",
      referenceMin: 12,
      referenceMax: 16,
      isFlagged: false,
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "No body date; using upload date.",
      category: "blood_counts",
      relevanceReasons: JSON.stringify(["cancer_care_monitoring"]),
      sourcePanel: "CBC",
      clinicalNote: null,
      createdAt: now,
      updatedAt: now,
    });

    const rows = await getPatientLabResults(patientId, { limit: 10 });

    expect(rows[0]).toMatchObject({
      dateConfidence: "low",
      dateSource: "upload_date",
      dateNote: "No body date; using upload date.",
      dateLabel: "Date unknown",
      dateDetail: "Uploaded 2026-03-09",
      observedAt: "2026-03-09",
    });
  });

  it("protects low-confidence upload dates in patient context snapshots", async () => {
    await context.db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId,
      documentId: null,
      sourceJobId: null,
      biomarker: "HEMOGLOBIN",
      resultType: "numeric",
      value: 12.4,
      stringValue: null,
      unit: "g/dL",
      referenceMin: 12,
      referenceMax: 16,
      isFlagged: false,
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "No body date; using upload date.",
      category: "blood_counts",
      relevanceReasons: JSON.stringify(["cancer_care_monitoring"]),
      sourcePanel: "CBC",
      clinicalNote: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId,
      documentId: null,
      sourceJobId: null,
      eventType: "test",
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "No body date; using upload date.",
      title: "CBC reviewed",
      description: "Uploaded report had no observed date.",
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    const snapshot = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });

    expect(snapshot?.summary).toContain(
      "Date unknown (stored under upload date 2026-03-09 for review)",
    );
    expect(snapshot?.summary).not.toContain("| 2026-03-09 |");
  });
});
