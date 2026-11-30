import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import {
  caseRefreshes,
  clinicalReviewTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
  patientResolutionCommands,
  patientResolutionPhases,
} from "~/lib/database/schema";
import { getPatientActions } from "~/lib/services/patient-action-queries.server";
import {
  resolvePatientAction,
  resumePatientResolutionCommands,
} from "~/lib/services/patient-action-resolution.server";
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
