import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  biomarkerResults,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("patient dashboard biomarker filtering", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getPatientBiomarkers: typeof import("~/lib/services/patient-dashboard.server").getPatientBiomarkers;
  let getPatientLabResults: typeof import("~/lib/services/patient-dashboard.server").getPatientLabResults;

  const patientId = randomUUID();
  const documentId = randomUUID();
  const sourceJobId = randomUUID();

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/patient-dashboard.server");
    getPatientBiomarkers = module.getPatientBiomarkers;
    getPatientLabResults = module.getPatientLabResults;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const now = new Date();

    await context.db.delete(biomarkerResults);
    await context.db.delete(documents);
    await context.db.delete(user);

    await context.db.insert(user).values({
      id: patientId,
      name: "Biomarker Patient",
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

    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      storageKey: `test/${documentId}`,
      checksum: "abc123",
      contentType: "application/pdf",
      sizeBytes: 1024,
      status: "ready",
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
      id: sourceJobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
  });

  it("shows clinically relevant extracted and manual culture findings", async () => {
    const now = new Date();

    await context.db.insert(biomarkerResults).values([
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId,
        biomarker: "Aerobic Culture",
        resultType: "qualitative",
        value: null,
        stringValue: "Negative",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-04-10",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId,
        biomarker: "KRAS",
        resultType: "qualitative",
        value: null,
        stringValue: "No somatic mutation detected (wild-type)",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-04-10",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId: null,
        biomarker: "Aerobic Culture",
        resultType: "qualitative",
        value: null,
        stringValue: "Manually added note",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-04-11",
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const rows = await getPatientLabResults(patientId, { limit: 10 });

    expect(
      rows.some(
        (row) =>
          row.documentId === documentId && row.biomarker === "Aerobic Culture",
      ),
    ).toBe(true);
    expect(
      rows.some(
        (row) => row.documentId === documentId && row.biomarker === "KRAS",
      ),
    ).toBe(true);
    expect(
      rows.some(
        (row) => row.documentId === null && row.biomarker === "Aerobic Culture",
      ),
    ).toBe(true);
  });

  it("returns all eligible lab results for the lab results page", async () => {
    const now = new Date();

    await context.db.insert(biomarkerResults).values([
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId,
        biomarker: "HEMOGLOBIN",
        resultType: "numeric",
        value: 142,
        stringValue: null,
        unit: "g/L",
        referenceMin: 130,
        referenceMax: 170,
        isFlagged: false,
        observedAt: "2026-04-10",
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
        documentId,
        sourceJobId,
        biomarker: "KRAS",
        resultType: "qualitative",
        value: null,
        stringValue: "No somatic mutation detected (wild-type)",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-04-10",
        category: "cancer_biomarker",
        relevanceReasons: JSON.stringify(["oncology_relevant"]),
        sourcePanel: "NGS",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const rows = await getPatientLabResults(patientId, { limit: 10 });

    expect(rows.map((row) => row.biomarker)).toEqual(["HEMOGLOBIN", "KRAS"]);
    expect(rows[0]).toMatchObject({
      category: "blood_counts",
      relevanceReasons: ["cancer_care_monitoring"],
      sourcePanel: "CBC",
    });
  });

  it("returns only cancer biomarkers for oncology-specific selectors", async () => {
    const now = new Date();

    await context.db.insert(biomarkerResults).values([
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId,
        biomarker: "HEMOGLOBIN",
        resultType: "numeric",
        value: 142,
        stringValue: null,
        unit: "g/L",
        referenceMin: 130,
        referenceMax: 170,
        isFlagged: false,
        observedAt: "2026-04-10",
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
        documentId,
        sourceJobId,
        biomarker: "KRAS",
        resultType: "qualitative",
        value: null,
        stringValue: "No somatic mutation detected (wild-type)",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-04-10",
        category: "cancer_biomarker",
        relevanceReasons: JSON.stringify(["oncology_relevant"]),
        sourcePanel: "NGS",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const rows = await getPatientBiomarkers(patientId, { limit: 10 });

    expect(rows.map((row) => row.biomarker)).toEqual(["KRAS"]);
  });
});
