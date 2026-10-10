import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  biomarkerResults,
  patientContextSnapshots,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import {
  buildPatientDateDisplay,
  formatPatientDateDisplayText,
  getPatientDateGroupLabel,
} from "~/lib/services/patient-dashboard/types";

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

  it("formats low-confidence upload fallback dates as unknown for dashboard consumers", () => {
    const display = buildPatientDateDisplay({
      storedDate: "2026-03-09",
      source: "upload_date",
      confidence: "low",
      note: "No body date; using upload date.",
    });

    expect(
      formatPatientDateDisplayText(display, {
        storedDate: "2026-03-09",
        formattedDate: "Mar 9, 2026",
      }),
    ).toBe("Date unknown (Uploaded 2026-03-09)");
  });

  it("prefers localized low-confidence labels over English DTO defaults", () => {
    const display = buildPatientDateDisplay({
      storedDate: "2026-03-09",
      source: "upload_date",
      confidence: "low",
      note: "No body date; using upload date.",
    });

    expect(
      formatPatientDateDisplayText(display, {
        storedDate: "2026-03-09",
        formattedDate: "9 mar 2026",
        unknownLabel: "Fecha desconocida",
        unknownDetail: "Subido el 2026-03-09",
      }),
    ).toBe("Fecha desconocida (Subido el 2026-03-09)");
  });

  it("keeps low-confidence upload fallback dates out of clinical month groups", () => {
    const display = buildPatientDateDisplay({
      storedDate: "2026-03-09",
      source: "upload_date",
      confidence: "low",
      note: "No body date; using upload date.",
    });

    expect(
      getPatientDateGroupLabel(display, {
        storedDate: "2026-03-09",
        formattedDate: "March 2026",
        fallbackLabel: "Unscheduled",
      }),
    ).toBe("Date unknown");
  });

  it("prefers localized low-confidence group labels over English DTO defaults", () => {
    const display = buildPatientDateDisplay({
      storedDate: "2026-03-09",
      source: "upload_date",
      confidence: "low",
      note: "No body date; using upload date.",
    });

    expect(
      getPatientDateGroupLabel(display, {
        storedDate: "2026-03-09",
        formattedDate: "marzo de 2026",
        fallbackLabel: "Sin programar",
        unknownLabel: "Fecha desconocida",
      }),
    ).toBe("Fecha desconocida");
  });

  it("projects a language-matched derivative while retaining source dates and persisted narrative", async () => {
    const id = randomUUID();
    const original = { title: "生化检验", description: "血糖升高" };
    await context.db.insert(timelineEvents).values({
      id,
      patientId,
      eventType: "test",
      eventDate: "2025-09-16",
      eventDateSource: "manual",
      eventDateConfidence: "high",
      ...original,
      metadata: JSON.stringify({
        displayTranslations: {
          en: {
            sourceTitle: original.title,
            sourceDescription: original.description,
            title: "Biochemistry testing",
            description: "Elevated blood glucose",
            automatedTranslation: true,
            generatedAt: now.toISOString(),
          },
        },
      }),
      createdAt: now,
      updatedAt: now,
    });
    expect(
      (await getPatientTimeline(patientId, { language: "en" }))[0],
    ).toMatchObject({
      title: "Biochemistry testing",
      automatedTranslation: true,
      eventDate: "2025-09-16",
      dateSource: "manual",
    });
    expect(
      (await getPatientTimeline(patientId, { language: "zh" }))[0],
    ).toMatchObject(original);
    expect((await context.db.select().from(timelineEvents))[0]).toMatchObject(
      original,
    );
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

  it("does not let a recent low-confidence upload fallback displace a known timeline row before limiting", async () => {
    await context.db.insert(timelineEvents).values([
      {
        id: randomUUID(),
        patientId,
        documentId: null,
        sourceJobId: null,
        eventType: "test",
        eventDate: "2026-03-09",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: "No body date; using upload date.",
        title: "Fallback-dated upload",
        description: "Uploaded report had no observed date.",
        metadata: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId: null,
        sourceJobId: null,
        eventType: "scan",
        eventDate: "2025-01-15",
        eventDateSource: "entry_date",
        eventDateConfidence: "high",
        eventDateNote: null,
        title: "Confirmed clinical scan",
        description: "Known clinical date from report body.",
        metadata: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const rows = await getPatientTimeline(patientId, { limit: 1 });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      title: "Confirmed clinical scan",
      eventDate: "2025-01-15",
      dateSource: "entry_date",
      dateConfidence: "high",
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

  it("does not let a recent low-confidence upload fallback displace a known lab row before limiting", async () => {
    await context.db.insert(biomarkerResults).values([
      {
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
      },
      {
        id: randomUUID(),
        patientId,
        documentId: null,
        sourceJobId: null,
        biomarker: "CA 19-9",
        resultType: "numeric",
        value: 45.2,
        stringValue: null,
        unit: "U/mL",
        referenceMin: null,
        referenceMax: 37,
        isFlagged: true,
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        category: "cancer_biomarker",
        relevanceReasons: JSON.stringify(["oncology_relevant"]),
        sourcePanel: "Tumor markers",
        clinicalNote: "Above range",
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const rows = await getPatientLabResults(patientId, { limit: 1 });

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      biomarker: "CA 19-9",
      observedAt: "2025-01-15",
      dateSource: "entry_date",
      dateConfidence: "high",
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

  it("keeps known timeline rows in patient context snapshots when low-confidence fallbacks would fill the limit", async () => {
    await context.db.insert(timelineEvents).values([
      ...Array.from({ length: 25 }, (_, index) => ({
        id: randomUUID(),
        patientId,
        documentId: null,
        sourceJobId: null,
        eventType: "test",
        eventDate: "2026-03-09",
        eventDateSource: "upload_date" as const,
        eventDateConfidence: "low" as const,
        eventDateNote: "No body date; using upload date.",
        title: `Fallback upload ${String(index + 1).padStart(2, "0")}`,
        description: "Uploaded report had no observed date.",
        metadata: null,
        createdAt: now,
        updatedAt: now,
      })),
      {
        id: randomUUID(),
        patientId,
        documentId: null,
        sourceJobId: null,
        eventType: "scan",
        eventDate: "2025-01-15",
        eventDateSource: "entry_date",
        eventDateConfidence: "high",
        eventDateNote: null,
        title: "Confirmed clinical scan",
        description: "Known clinical date from report body.",
        metadata: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const snapshot = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });
    const summary = snapshot?.summary ?? "";

    expect(summary).toContain("Confirmed clinical scan");
    expect(summary.indexOf("Confirmed clinical scan")).toBeLessThan(
      summary.indexOf("Fallback upload"),
    );
  });
});
