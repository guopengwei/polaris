import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import {
  biomarkerResults,
  caseRefreshes,
  clinicalReviewTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
  patientProfiles,
  patientResolutionCommands,
  patientResolutionPhases,
  timelineEvents,
} from "~/lib/database/schema";
import {
  getPatientActionDetails,
  getPatientActions,
} from "~/lib/services/patient-action-queries.server";
import {
  resolvePatientAction,
  resumePatientResolutionCommands,
} from "~/lib/services/patient-action-resolution.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { selectClinicalBiomarkerTrendReadings } from "~/lib/services/patient-dashboard/chronology";
import {
  getPatientLabResults,
  getPatientTimeline,
} from "~/lib/services/patient-dashboard.server";
import { readTumorBoardSourceText } from "~/lib/services/tumor-board-source-text.server";
import { constructPatientEvidenceManifest } from "~/lib/trial-candidate-assessment";
import { dispose, fixture } from "./utils/patient-actions-fixture";

async function record() {
  const context = await fixture();
  const now = new Date();
  await context.db.insert(documents).values({
    id: "ready-record",
    patientId: "patient-fixture",
    title: "Fixture",
    storageKey: "ready.pdf",
    checksum: "ready",
    contentType: "application/pdf",
    sizeBytes: 10,
    status: "ready",
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentProcessingJobs).values({
    id: "prior-record",
    documentId: "ready-record",
    patientId: "patient-fixture",
    jobType: "manual_review",
    status: "completed",
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentInsights).values({
    jobId: "prior-record",
    documentId: "ready-record",
    patientId: "patient-fixture",
    summary: "Earlier",
    markdown: "Earlier record",
    insightMetadata: JSON.stringify({
      manualOverride: true,
      needsManualReview: false,
    }),
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(clinicalReviewTasks).values({
    id: "ready-review",
    patientId: "patient-fixture",
    kind: "document_review",
    status: "resolved",
    sourceDocumentId: "ready-record",
    inputFingerprint: "ready",
    policyVersion: "test",
    createdAt: now,
    updatedAt: now,
  });
  const issue = (
    await getPatientActions("patient-fixture", "patient-fixture")
  ).issues.find((issue) => issue.id === "document:ready-record");
  if (!issue) throw new Error("missing_issue");
  const input = {
    patientId: "patient-fixture",
    actorId: "patient-fixture",
    issueId: issue.id,
    expectedRevision: issue.revision,
    sourceFingerprint: issue.fingerprint,
    idempotencyKey: "ready-correction",
    decision: {
      type: "document",
      markdown: "Corrected record",
      facts: {
        diagnoses: ["Corrected disease"],
        treatments: [],
        medications: [],
        documentDate: null,
      },
      reason: "Compared with original",
    },
  };
  return { context, input };
}
it("repairs a ready record after interrupted completion exactly once", async () => {
  const { context, input } = await record();
  try {
    const originalPrepare = context.env.DB.prepare.bind(context.env.DB);
    let fail = true;
    const update = vi
      .spyOn(context.env.DB, "prepare")
      .mockImplementation((query) => {
        if (query.startsWith('update "documents" set "status"') && fail) {
          fail = false;
          throw new Error("interrupted_before_document_ready");
        }
        return originalPrepare(query);
      });
    const result = await resolvePatientAction(input);
    expect(result.state).toBe("saved_pending");
    update.mockRestore();
    expect(await resumePatientResolutionCommands()).toBe(1);
    expect(await resumePatientResolutionCommands()).toBe(0);
    expect(
      await context.db.query.documents.findFirst({
        where: eq(documents.id, "ready-record"),
      }),
    ).toMatchObject({
      status: "ready",
      statusVersion: 1,
      lastResolutionCommandId: result.commandId,
    });
    expect(
      await context.db.query.patientResolutionPhases.findFirst({
        where: eq(patientResolutionPhases.id, `${result.commandId}:complete`),
      }),
    ).toBeTruthy();
  } finally {
    vi.restoreAllMocks();
    dispose(context);
  }
});
it("never revives a record archived after an interrupted decision", async () => {
  const { context, input } = await record();
  try {
    const put = vi
      .spyOn(context.env.R2, "put")
      .mockRejectedValue(new Error("storage unavailable"));
    const result = await resolvePatientAction(input);
    expect(result.state).toBe("saved_pending");
    put.mockRestore();
    await context.db
      .update(documents)
      .set({ status: "archived", statusVersion: 1 })
      .where(eq(documents.id, "ready-record"));
    expect(await resumePatientResolutionCommands()).toBe(1);
    expect(
      await context.db.query.documents.findFirst({
        where: eq(documents.id, "ready-record"),
      }),
    ).toMatchObject({ status: "archived", statusVersion: 1 });
    expect(
      await context.db.query.patientResolutionPhases.findFirst({
        where: eq(patientResolutionPhases.id, `${result.commandId}:superseded`),
      }),
    ).toBeTruthy();
    expect(
      await context.db.select().from(patientResolutionCommands),
    ).toHaveLength(1);
    await expect(resolvePatientAction(input)).rejects.toMatchObject({
      status: 409,
    });
  } finally {
    vi.restoreAllMocks();
    dispose(context);
  }
});

it("keeps unchanged confirmed facts without another snapshot or successor", async () => {
  const { context, input } = await record();
  try {
    expect((await resolvePatientAction(input)).state).toBe("resuming");
    const issues = await getPatientActions(
      "patient-fixture",
      "patient-fixture",
    );
    const issue = issues.issues.find((issue) => issue.id === input.issueId);
    if (!issue) throw new Error("missing_issue");
    const snapshots = await context.db.select().from(patientContextSnapshots);
    const refreshes = await context.db.select().from(caseRefreshes);
    const result = await resolvePatientAction({
      ...input,
      expectedRevision: issue.revision,
      sourceFingerprint: issue.fingerprint,
      idempotencyKey: "same-facts",
      decision: { ...input.decision, reason: "Reconfirmed" },
    });
    expect(result.state).toBe("saved");
    expect(
      await context.db.select().from(patientContextSnapshots),
    ).toHaveLength(snapshots.length);
    expect(await context.db.select().from(caseRefreshes)).toHaveLength(
      refreshes.length,
    );
    expect(
      await context.db.query.documents.findFirst({
        where: eq(documents.id, "ready-record"),
      }),
    ).toMatchObject({
      statusVersion: 2,
      lastResolutionCommandId: result.commandId,
    });
  } finally {
    dispose(context);
  }
});

const patient = "patient-fixture";
async function reviewedRecord() {
  const { context, input } = await record();
  const now = new Date();
  await context.db.insert(patientProfiles).values({
    patientId: patient,
    primaryDiagnosis: "Colorectal cancer",
    createdAt: now,
    updatedAt: now,
  });
  await context.db
    .update(documents)
    .set({
      documentDate: "2024-02-01",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
    })
    .where(eq(documents.id, "ready-record"));
  const source = {
    documentId: "ready-record",
    patientId: patient,
    sourceJobId: "prior-record",
    createdAt: now,
    updatedAt: now,
  };
  await context.db.insert(biomarkerResults).values([
    {
      ...source,
      id: "sibling",
      biomarker: "CEA",
      resultType: "numeric",
      category: "cancer_biomarker",
      unit: "ng/mL",
      value: 98,
      isFlagged: true,
      observedAt: "2025-09-12",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "Uncertain date",
      clinicalNote: "Verify value",
      sourcePanel: "Panel A",
      relevanceReasons: '["oncology_relevant","outside_range"]',
    },
    {
      ...source,
      id: "editable",
      biomarker: "KRAS",
      resultType: "qualitative",
      category: "cancer_biomarker",
      stringValue: "Not detected",
      observedAt: "2025-07-02",
      observedAtSource: "entry_date",
      observedAtConfidence: "medium",
      observedAtNote: "Reported date",
    },
  ]);
  await context.db.insert(timelineEvents).values({
    ...source,
    id: "earlier-event",
    eventType: "treatment",
    title: "Earlier synthetic therapy",
    eventDate: "2025-03-10",
    eventDateSource: "title_date",
    eventDateConfidence: "medium",
    eventDateNote: "From title",
    metadata: '{"source":"fixture"}',
  });
  const details = () =>
    getPatientActionDetails(patient, patient, input.issueId);
  const { issue } = await details();
  return {
    context,
    input: {
      ...input,
      expectedRevision: issue.revision,
      sourceFingerprint: issue.fingerprint,
    },
    details,
  };
}

it("replays a diagnosis-only edit with original evidence intact, then honors an explicit clear", async () => {
  const { context, input, details } = await reviewedRecord();
  try {
    const before = await context.db.select().from(biomarkerResults);
    const put = vi
      .spyOn(context.env.R2, "put")
      .mockRejectedValueOnce(new Error("temporary storage failure"));
    const response = await resolvePatientAction(input);
    put.mockRestore();
    expect(response.state).toBe("saved_pending");
    expect(await getPatientLabResults(patient)).toHaveLength(0);
    expect(await resumePatientResolutionCommands()).toBe(1);
    expect((await resolvePatientAction(input)).commandId).toBe(
      response.commandId,
    );
    const insight = await context.db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, `manual:${response.commandId}`),
    });
    expect(JSON.parse(insight?.insightMetadata ?? "{}")).toMatchObject({
      retainedLabSourceJobIds: ["prior-record"],
      retainedTimelineSourceJobIds: ["prior-record"],
      structuredExtraction: {
        dateReview: { lowConfidenceLabResults: 1, required: true },
      },
    });
    expect(await context.db.select().from(biomarkerResults)).toEqual(before);
    expect(await getPatientLabResults(patient)).toHaveLength(2);
    expect(await getPatientTimeline(patient)).toMatchObject([
      { id: "earlier-event" },
    ]);
    const snapshot = await ensureLatestSnapshot(context.db, patient);
    if (!snapshot) throw new Error("no snapshot");
    expect(snapshot.summary).toContain("Earlier synthetic therapy");
    expect(snapshot.summary).toContain("CEA");
    const manifest = await constructPatientEvidenceManifest({
      db: context.db,
      contextSnapshot: snapshot,
    });
    expect(manifest.snapshot.evidence.map((row) => row.id)).toEqual(
      expect.arrayContaining([
        "biomarker-fact:sibling",
        "timeline-treatment:earlier-event",
      ]),
    );
    const { issue } = await details();
    await resolvePatientAction({
      ...input,
      idempotencyKey: "clear",
      expectedRevision: issue.revision,
      sourceFingerprint: issue.fingerprint,
      decision: {
        ...input.decision,
        facts: {
          ...input.decision.facts,
          labResults: [],
          timelineEvents: [],
        },
      },
    });
    expect(await getPatientLabResults(patient)).toHaveLength(0);
    expect(await getPatientTimeline(patient)).toHaveLength(0);
    const cleared = await ensureLatestSnapshot(context.db, patient);
    if (!cleared) throw new Error("no updated snapshot");
    expect(cleared.summary).not.toContain("Earlier synthetic therapy");
    expect(cleared.summary).not.toContain("CEA");
    const next = await constructPatientEvidenceManifest({
      db: context.db,
      contextSnapshot: cleared,
    });
    expect(next.snapshot.evidence.map((row) => row.id)).not.toContain(
      "biomarker-fact:sibling",
    );
  } finally {
    vi.restoreAllMocks();
    dispose(context);
  }
});

it("patches one lab and the authoritative report date without attesting unrelated dates", async () => {
  const { context, input, details } = await reviewedRecord();
  try {
    const sibling = () =>
      context.db.query.biomarkerResults.findFirst({
        where: eq(biomarkerResults.id, "sibling"),
      });
    const original = await sibling();
    const record = (await details()).evidence[0];
    expect(
      record?.labResults.find((row) => row.reviewId === "sibling"),
    ).toMatchObject({
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      abnormalFlag: true,
      sourcePanel: "Panel A",
    });
    const change = {
      reviewId: "editable",
      type: "qualitative",
      name: "KRAS",
      value: "No somatic mutation detected",
      observedAt: "2025-07-02",
    };
    const edit = {
      ...input,
      decision: {
        ...input.decision,
        facts: {
          ...input.decision.facts,
          documentDate: "2024-02-03",
          sourceJobId: "prior-record",
          removedLabIds: [],
          labResults: [change],
        },
      },
    };
    await expect(
      resolvePatientAction({
        ...edit,
        decision: {
          ...edit.decision,
          facts: {
            ...edit.decision.facts,
            labResults: [{ ...change, observedAt: "2025-05-05" }],
          },
        },
      }),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      resolvePatientAction({
        ...edit,
        decision: {
          ...edit.decision,
          facts: {
            ...edit.decision.facts,
            sourceJobId: "unrelated",
          },
        },
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect((await resolvePatientAction(edit)).state).toBe("resuming");
    expect(await sibling()).toEqual(original);
    expect(
      await context.db.query.documents.findFirst({
        where: eq(documents.id, "ready-record"),
      }),
    ).toMatchObject({
      documentDate: "2024-02-03",
      documentDateSource: "manual",
      documentDateConfidence: "high",
    });
    const rows = await getPatientLabResults(patient);
    const fallback = rows.find((row) => row.id === "sibling");
    if (!fallback) throw new Error("missing preserved sibling");
    expect(fallback).toMatchObject({
      isFlagged: true,
      dateSource: "upload_date",
      dateConfidence: "low",
      dateLabel: "Date unknown",
      dateNote: "Uncertain date",
    });
    const known = {
      ...fallback,
      id: "known",
      dateConfidence: "high" as const,
      dateSource: "entry_date" as const,
      observedAt: "2024-01-01",
    };
    expect(selectClinicalBiomarkerTrendReadings([fallback, known])).toEqual([
      known,
    ]);
    expect(rows.find((row) => row.biomarker === "KRAS")).toMatchObject({
      isFlagged: false,
      dateSource: "entry_date",
      dateConfidence: "medium",
      dateNote: "Reported date",
    });
    expect(await getPatientTimeline(patient)).toMatchObject([
      {
        id: "earlier-event",
        dateSource: "title_date",
        dateConfidence: "medium",
      },
    ]);
  } finally {
    dispose(context);
  }
});

it("filters archive and supersession before the active-view limit while keeping manual history", async () => {
  const { context } = await reviewedRecord();
  try {
    const now = new Date();
    const manual = {
      patientId: patient,
      documentId: null,
      sourceJobId: null,
      createdAt: now,
      updatedAt: now,
    };
    await context.db.insert(biomarkerResults).values({
      ...manual,
      id: "manual-lab",
      biomarker: "CEA",
      resultType: "numeric",
      value: 1,
      unit: "ng/mL",
      observedAt: "2020-01-01",
    });
    await context.db.insert(timelineEvents).values({
      ...manual,
      id: "manual-event",
      title: "Older manual event",
      eventType: "test",
      eventDate: "2020-01-01",
    });
    await context.db.insert(documentProcessingJobs).values({
      id: "successor",
      jobType: "ingest",
      documentId: "ready-record",
      patientId: patient,
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    for (const state of ["ready", "archived"] as const) {
      await context.db
        .update(documents)
        .set({ status: state })
        .where(eq(documents.id, "ready-record"));
      expect(await getPatientLabResults(patient, { limit: 1 })).toMatchObject([
        { id: "manual-lab" },
      ]);
      expect(await getPatientTimeline(patient, { limit: 1 })).toMatchObject([
        { id: "manual-event" },
      ]);
    }
    expect(await context.db.select().from(biomarkerResults)).toHaveLength(3);
    expect(await context.db.select().from(timelineEvents)).toHaveLength(2);
  } finally {
    dispose(context);
  }
});

it.each(["correct", "remove"])(
  "keeps superseded OCR out of accepted %s projections",
  async (action) => {
    const { context, input } = await reviewedRecord();
    try {
      const transcript = "HER2 positive";
      await context.db
        .update(documentInsights)
        .set({ markdown: transcript })
        .where(eq(documentInsights.jobId, "prior-record"));
      await context.db
        .update(biomarkerResults)
        .set({
          biomarker: "HER2",
          stringValue: "positive",
          clinicalNote: transcript,
        })
        .where(eq(biomarkerResults.id, "editable"));
      const { issue } = await getPatientActionDetails(
        patient,
        patient,
        input.issueId,
      );
      const result = await resolvePatientAction({
        ...input,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        decision: {
          ...input.decision,
          markdown: transcript,
          facts: {
            ...input.decision.facts,
            diagnoses: [],
            sourceJobId: "prior-record",
            removedLabIds: action === "remove" ? ["editable"] : [],
            labResults:
              action === "remove"
                ? []
                : [
                    {
                      reviewId: "editable",
                      type: "qualitative",
                      name: "HER2",
                      value: "negative",
                      observedAt: "2025-07-02",
                    },
                  ],
          },
        },
      });
      const insight = await context.db.query.documentInsights.findFirst({
        where: eq(documentInsights.jobId, `manual:${result.commandId}`),
      });
      if (!insight) throw new Error("no correction");
      const source = await readTumorBoardSourceText({
        insight,
        r2: context.env.R2,
      });
      const snapshot = await ensureLatestSnapshot(context.db, patient);
      for (const text of [source, insight.summary, snapshot?.summary]) {
        expect(text).toContain("CEA");
        expect(text).not.toContain(transcript);
        if (action === "remove") expect(text).not.toContain("HER2");
        else expect(text).toContain("HER2: negative");
      }
      expect(
        (
          await context.db.query.documentInsights.findFirst({
            where: eq(documentInsights.jobId, "prior-record"),
          })
        )?.markdown,
      ).toBe(transcript);
    } finally {
      dispose(context);
    }
  },
);

it.each(["source-change", "lost-ack"])(
  "guards a document exclusion through %s",
  async (mode) => {
    const { context, input } = await record();
    try {
      const skip = {
        ...input,
        decision: { type: "exclude", reason: "Wrong record" },
      };
      const originalPrepare = context.env.DB.prepare.bind(context.env.DB);
      let fail = true;
      const update = vi
        .spyOn(context.env.DB, "prepare")
        .mockImplementation((query) => {
          if (
            query.startsWith(
              mode === "source-change"
                ? 'update "documents" set "status"'
                : 'update "clinical_review_tasks" set "status"',
            ) &&
            fail
          ) {
            fail = false;
            throw new Error("test interruption");
          }
          return originalPrepare(query);
        });
      const pending = await resolvePatientAction(skip);
      update.mockRestore();
      expect(pending.state).toBe("saved_pending");
      if (mode === "source-change")
        await context.db
          .update(documents)
          .set({ statusVersion: 1, title: "New revision" })
          .where(eq(documents.id, "ready-record"));
      await resumePatientResolutionCommands();
      const task = await context.db.query.clinicalReviewTasks.findFirst({
        where: eq(clinicalReviewTasks.id, "ready-review"),
      });
      const document = await context.db.query.documents.findFirst({
        where: eq(documents.id, "ready-record"),
      });
      if (mode === "source-change") {
        expect(task?.status).toBe("resolved");
        expect(document?.status).toBe("ready");
        await expect(resolvePatientAction(skip)).rejects.toMatchObject({
          status: 409,
        });
      } else {
        expect(task?.status).toBe("excluded");
        expect(document).toMatchObject({
          status: "archived",
          statusVersion: 1,
          lastResolutionCommandId: pending.commandId,
        });
        expect((await resolvePatientAction(skip)).commandId).toBe(
          pending.commandId,
        );
      }
    } finally {
      vi.restoreAllMocks();
      dispose(context);
    }
  },
);
