import { describe, expect, it } from "vitest";

import {
  documentMetadataSchema,
  extractionMetadataSchema,
  insightMetadataSchema,
  parseInsightMetadata,
  parsePatientSnapshotMetadata,
  patientSnapshotMetadataSchema,
  serializeDocumentMetadata,
  serializePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";

describe("document metadata contracts", () => {
  it("adds schemaVersion defaults and preserves document extension fields", () => {
    expect(
      documentMetadataSchema.parse({
        originalFileName: "scan.pdf",
        source: "upload-link",
      }),
    ).toMatchObject({
      schemaVersion: 1,
      originalFileName: "scan.pdf",
      source: "upload-link",
    });
  });

  it("serializes upload metadata through the document contract", () => {
    expect(
      JSON.parse(
        serializeDocumentMetadata({
          schemaVersion: 0,
          originalFileName: "scan.pdf",
          sanitizedFileName: "scan.pdf",
          warnings: ["signature warning"],
          uploadLinkId: "link-1",
        }),
      ),
    ).toMatchObject({
      schemaVersion: 1,
      originalFileName: "scan.pdf",
      sanitizedFileName: "scan.pdf",
      warnings: ["signature warning"],
      uploadLinkId: "link-1",
    });
  });

  it("parses extraction metadata with schema defaults", () => {
    expect(
      extractionMetadataSchema.parse({
        model: "gemini-4-hydrogen",
        latencyMs: 250,
        fallbackUsed: false,
      }),
    ).toMatchObject({
      schemaVersion: 1,
      model: "gemini-4-hydrogen",
      latencyMs: 250,
      fallbackUsed: false,
    });
  });

  it("parses the current insight metadata shape", () => {
    expect(
      insightMetadataSchema.parse({
        checksum: "abc",
        chunkCount: 2,
        needsManualReview: true,
        manualReviewReason: "extraction_error",
        structuredExtraction: { biomarkers: 1 },
      }),
    ).toMatchObject({
      schemaVersion: 1,
      checksum: "abc",
      chunkCount: 2,
      needsManualReview: true,
      structuredExtraction: { biomarkers: 1 },
    });
  });

  it("parses JSON insight metadata at consumer boundaries", () => {
    expect(
      parseInsightMetadata(
        JSON.stringify({
          checksum: "abc",
          chunkManifest: [{ index: 0 }],
        }),
      ),
    ).toMatchObject({
      schemaVersion: 1,
      checksum: "abc",
      chunkManifest: [{ index: 0 }],
    });
    expect(parseInsightMetadata("not-json")).toBeNull();
  });

  it("accepts snapshot metadata document ids as structured arrays", () => {
    expect(
      patientSnapshotMetadataSchema.parse({
        dataHash: "hash-1",
        documentIds: ["doc-1", "doc-2"],
      }),
    ).toMatchObject({
      schemaVersion: 3,
      dataHash: "hash-1",
      documentIds: ["doc-1", "doc-2"],
    });
  });

  it("serializes and parses patient snapshot metadata with document ids", () => {
    const serialized = serializePatientSnapshotMetadata({
      dataHash: "hash-1",
      documentIds: ["doc-1", "doc-2"],
      source: "snapshot-builder",
    });

    expect(parsePatientSnapshotMetadata(serialized)).toMatchObject({
      schemaVersion: 3,
      dataHash: "hash-1",
      documentIds: ["doc-1", "doc-2"],
      source: "snapshot-builder",
    });
  });

  it("preserves ambiguous candidates and a caregiver-selected condition", () => {
    const serialized = serializePatientSnapshotMetadata({
      conditionCandidates: [
        {
          label: "Lung cancer",
          sourceDocumentId: "doc-1",
          sourceJobId: "job-1",
        },
        {
          label: "Breast cancer",
          sourceDocumentId: "doc-2",
          sourceJobId: "job-2",
        },
      ],
      condition: {
        label: "Breast cancer",
        source: "diagnosis_entity",
        selectionRule: "caregiver_selected_diagnosis_v1",
        sourceDocumentId: "doc-2",
        sourceJobId: "job-2",
        selectedByUserId: "caregiver-1",
        selectedAt: "2026-08-21T15:00:00.000Z",
      },
    });

    expect(parsePatientSnapshotMetadata(serialized)).toMatchObject({
      conditionCandidates: [
        { label: "Lung cancer" },
        { label: "Breast cancer" },
      ],
      condition: {
        label: "Breast cancer",
        selectionRule: "caregiver_selected_diagnosis_v1",
        selectedByUserId: "caregiver-1",
      },
    });
  });

  it("continues to parse immutable version 1 patient snapshots", () => {
    expect(
      parsePatientSnapshotMetadata(
        JSON.stringify({
          schemaVersion: 1,
          dataHash: "legacy-hash",
          documentIds: ["legacy-doc"],
        }),
      ),
    ).toMatchObject({
      schemaVersion: 1,
      dataHash: "legacy-hash",
      documentIds: ["legacy-doc"],
    });
  });
});
