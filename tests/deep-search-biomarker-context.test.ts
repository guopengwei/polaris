import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  biomarkerResults,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

type PatientContextSnapshot = typeof patientContextSnapshots.$inferSelect;
type BiomarkerResultInsert = typeof biomarkerResults.$inferInsert;

describe("deep-search biomarker context date provenance", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let buildDeepSearchContext: typeof import("~/lib/services/deep-search-worker.server").buildDeepSearchContext;

  const patientId = randomUUID();
  const now = new Date("2026-03-09T12:00:00.000Z");

  function buildSnapshot(id = randomUUID()): PatientContextSnapshot {
    return {
      id,
      patientId,
      snapshotLevel: "patient",
      schemaVersion: 1,
      inputHash: `${id}-hash`,
      documentIds: "[]",
      documentCount: 0,
      summary: "Patient context summary.",
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    };
  }

  function makeBiomarkerResult({
    biomarker,
    observedAt,
    ...overrides
  }: Partial<BiomarkerResultInsert> &
    Pick<
      BiomarkerResultInsert,
      "biomarker" | "observedAt"
    >): BiomarkerResultInsert {
    return {
      id: randomUUID(),
      patientId,
      documentId: null,
      sourceJobId: null,
      biomarker,
      resultType: "qualitative",
      value: null,
      stringValue: "Detected",
      unit: "",
      referenceMin: null,
      referenceMax: null,
      isFlagged: false,
      observedAt,
      observedAtSource: "document_date",
      observedAtConfidence: "high",
      observedAtNote: null,
      category: "cancer_biomarker",
      relevanceReasons: JSON.stringify(["oncology_relevant"]),
      sourcePanel: "NGS",
      clinicalNote: null,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
  }

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;

    const deepSearchModule = await import(
      "~/lib/services/deep-search-worker.server"
    );
    buildDeepSearchContext = deepSearchModule.buildDeepSearchContext;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(biomarkerResults).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(user).run();

    await context.db.insert(user).values({
      id: patientId,
      name: "Deep Search Date Patient",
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

  it("does not present low-confidence upload fallback dates as observed chronology", async () => {
    await context.db.insert(biomarkerResults).values([
      {
        id: randomUUID(),
        patientId,
        documentId: null,
        sourceJobId: null,
        biomarker: "EGFR",
        resultType: "qualitative",
        value: null,
        stringValue: "exon 19 deletion",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-03-10",
        observedAtSource: "document_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        category: "cancer_biomarker",
        relevanceReasons: JSON.stringify(["oncology_relevant"]),
        sourcePanel: "NGS",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId: null,
        sourceJobId: null,
        biomarker: "KRAS",
        resultType: "qualitative",
        value: null,
        stringValue: "G12D",
        unit: "",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2026-03-09",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: "No body date; using upload date.",
        category: "cancer_biomarker",
        relevanceReasons: JSON.stringify(["oncology_relevant"]),
        sourcePanel: "NGS",
        clinicalNote: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const snapshot: PatientContextSnapshot = {
      id: "snapshot-1",
      patientId,
      snapshotLevel: "patient",
      schemaVersion: 1,
      inputHash: "snapshot-hash",
      documentIds: "[]",
      documentCount: 0,
      summary: "Patient context summary.",
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    };

    const deepSearchContext = await buildDeepSearchContext(patientId, {
      snapshot,
      uiLanguage: "en",
    });

    expect(deepSearchContext.biomarkerContext).toContain(
      "EGFR: exon 19 deletion (Observed 2026-03-10)",
    );
    expect(deepSearchContext.biomarkerContext).toContain(
      "KRAS: G12D (Observed Date unknown (Uploaded 2026-03-09))",
    );
    expect(deepSearchContext.biomarkerContext).not.toContain(
      "KRAS: G12D (Observed 2026-03-09)",
    );
  });

  it("filters cancer biomarkers before applying the context limit", async () => {
    await context.db.insert(biomarkerResults).values([
      makeBiomarkerResult({
        biomarker: "ALT",
        stringValue: "56",
        observedAt: "2026-03-12",
        category: "other_relevant",
        relevanceReasons: JSON.stringify(["commonly_monitored"]),
        sourcePanel: "CMP",
      }),
      makeBiomarkerResult({
        biomarker: "Hemoglobin",
        stringValue: "10.2",
        observedAt: "2026-03-11",
        category: "other_relevant",
        relevanceReasons: JSON.stringify(["outside_range"]),
        sourcePanel: "CBC",
      }),
      makeBiomarkerResult({
        biomarker: "EGFR",
        stringValue: "L858R",
        observedAt: "2026-02-20",
      }),
    ]);

    const deepSearchContext = await buildDeepSearchContext(patientId, {
      biomarkerLimit: 1,
      snapshot: buildSnapshot(),
      uiLanguage: "en",
    });

    expect(deepSearchContext.biomarkerContext).toContain(
      "EGFR: L858R (Observed 2026-02-20)",
    );
    expect(deepSearchContext.biomarkerContext).not.toContain("ALT");
    expect(deepSearchContext.biomarkerContext).not.toContain("Hemoglobin");
  });

  it("prioritizes known clinical biomarker dates before upload fallbacks when limited", async () => {
    await context.db.insert(biomarkerResults).values([
      makeBiomarkerResult({
        biomarker: "KRAS",
        stringValue: "G12D-1",
        observedAt: "2026-03-12",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: "No body date; using upload date.",
      }),
      makeBiomarkerResult({
        biomarker: "NRAS",
        stringValue: "Q61K",
        observedAt: "2026-03-11",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: "No body date; using upload date.",
      }),
      makeBiomarkerResult({
        biomarker: "BRAF",
        stringValue: "V600E",
        observedAt: "2026-03-10",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: "No body date; using upload date.",
      }),
      makeBiomarkerResult({
        biomarker: "EGFR",
        stringValue: "exon 19 deletion",
        observedAt: "2026-02-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
      }),
    ]);

    const deepSearchContext = await buildDeepSearchContext(patientId, {
      biomarkerLimit: 2,
      snapshot: buildSnapshot(),
      uiLanguage: "en",
    });

    expect(deepSearchContext.biomarkerContext).toContain(
      "EGFR: exon 19 deletion (Observed 2026-02-15)",
    );
    expect(deepSearchContext.biomarkerContext.split("\n")).toHaveLength(2);
    expect(deepSearchContext.biomarkerContext).toContain(
      "KRAS: G12D-1 (Observed Date unknown (Uploaded 2026-03-12))",
    );
    expect(deepSearchContext.biomarkerContext).not.toContain("NRAS");
    expect(deepSearchContext.biomarkerContext).not.toContain("BRAF");
  });
});
