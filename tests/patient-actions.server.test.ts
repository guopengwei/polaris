import { processCaseRefreshMessage } from "@workers/case-refresh/orchestrator";
import { claimLlmJob } from "@workers/shared/llm-jobs/runtime";
import { eq, sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import {
  biomarkerResults,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  deepSearchReports,
  documentAuditEntries,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  jobPaymentRecords,
  llmJobs,
  molecularTumorBoardReports,
  patientAnalysisState,
  patientConditionDecisions,
  patientContextSnapshots,
  patientResolutionCommands,
  patientResolutionPhases,
  secondOpinionReports,
  timelineEvents,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import { createFallbackSecondOpinionReport } from "~/lib/second-opinion/report";
import {
  getPatientActionDetails,
  getPatientActions,
} from "~/lib/services/patient-action-queries.server";
import { retryPatientAction } from "~/lib/services/patient-action-recovery.server";
import {
  resolvePatientAction,
  resumePatientResolutionCommands,
} from "~/lib/services/patient-action-resolution.server";
import { getOutstandingPatientPdfs } from "~/lib/services/patient-report-actions-read.server";
import { constructPatientEvidenceManifest } from "~/lib/trial-candidate-assessment/patient-evidence-manifest.server";
import { dispose, fixture } from "./utils/patient-actions-fixture";

describe("guided patient actions", () => {
  it("keeps a retryable timeout signature stable and bulk queue counts consistent", async () => {
    const context = await fixture();
    const now = new Date("2026-06-21T12:00:00Z");
    const patientId = "patient-fixture";
    const documentId = "timeout-record";
    const jobId = "timeout-job";
    try {
      await context.db.insert(documents).values({
        id: documentId,
        patientId,
        storageKey: "timeout.pdf",
        checksum: "timeout",
        contentType: "application/pdf",
        sizeBytes: 10,
        status: "manual_review",
        uploadedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(documentProcessingJobs).values({
        id: jobId,
        patientId,
        documentId,
        jobType: "extraction",
        status: "needs_manual_review",
        queuedAt: now,
        updatedAt: now,
      });
      await context.db.insert(documentInsights).values({
        jobId,
        patientId,
        documentId,
        insightMetadata: JSON.stringify({
          schemaVersion: 1,
          manualReviewReason: "extraction_error",
        }),
        extractionMetadata: JSON.stringify({
          schemaVersion: 1,
          providerError: {
            provider: "google",
            operation: "generate_content",
            status: 504,
          },
        }),
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(clinicalReviewTasks).values({
        id: "timeout-review",
        patientId,
        kind: "document_review",
        sourceDocumentId: documentId,
        inputFingerprint: "timeout",
        policyVersion: "test",
        createdAt: now,
        updatedAt: now,
      });
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(now);
      const first = await getPatientActions(patientId, patientId);
      expect(
        first.issues.find((issue) => issue.id === `document:${documentId}`),
      ).toMatchObject({ kind: "failure", nextRetryAt: null });
      vi.setSystemTime(new Date(now.getTime() + 15_000));
      expect((await getPatientActions(patientId, patientId)).signature).toBe(
        first.signature,
      );
      const { getQueuePatientActionCounts } = await import(
        "~/lib/services/support-queue-action-counts.server"
      );
      expect(
        (await getQueuePatientActionCounts([patientId])).get(patientId)?.counts,
      ).toEqual({
        input: first.counts.input,
        service: first.counts.service,
        total: first.counts.total,
      });
    } finally {
      vi.useRealTimers();
      dispose(context);
    }
  });
  it("collapses dependent blockers, persists a patient-confirmed condition and resumes only authorized affected work", async () => {
    const context = await fixture();
    try {
      const actions = await getPatientActions(
        "patient-fixture",
        "patient-fixture",
      );
      const issue = actions.issues.find((issue) => issue.kind === "condition");
      expect(issue?.affectedWork).toEqual([
        "guideline_recommendation",
        "guideline_analysis",
        "second_opinion",
      ]);
      if (!issue) throw new Error("missing_issue");
      const command = {
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        idempotencyKey: "condition-choice",
        decision: {
          type: "condition",
          label: "Fixture condition",
          provenance: "personal_knowledge",
          reason: "Known from my care history",
        },
      };
      expect(await resolvePatientAction(command)).toMatchObject({
        state: "resuming",
      });
      expect(await resolvePatientAction(command)).toMatchObject({
        state: "resuming",
      });
      expect(
        await context.db.select().from(patientConditionDecisions),
      ).toHaveLength(1);
      expect(
        await context.db.select().from(patientResolutionCommands),
      ).toHaveLength(1);
      expect(
        await context.db.select().from(patientResolutionPhases),
      ).toHaveLength(4);
      expect(
        await context.db.query.clinicalReviewTasks.findFirst({
          where: eq(clinicalReviewTasks.id, "condition-review"),
        }),
      ).toMatchObject({
        status: "resolved",
        reviewerAuthority: "patient-confirmed",
      });
      const items = await context.db.select().from(caseRefreshItems);
      expect(
        items
          .filter((item) => item.refreshId !== "refresh")
          .map((item) => item.workType),
      ).toEqual([
        "guideline_recommendation",
        "guideline_analysis",
        "second_opinion",
      ]);
      expect(
        items.find((item) => item.id === "item:trial_candidate_assessment")
          ?.status,
      ).toBe("failed");
      const snapshots = await context.db.select().from(patientContextSnapshots);
      const snapshot = snapshots.find((snapshot) => snapshot.id !== "snapshot");
      expect(snapshot?.metadata).toContain(
        '"reviewerAuthority":"patient-confirmed"',
      );
      if (!snapshot) throw new Error("missing_snapshot");
      const manifest = await constructPatientEvidenceManifest({
        db: context.db,
        contextSnapshot: snapshot,
      });
      expect(manifest.snapshot.evidence[0]).toMatchObject({
        value: "Fixture condition",
        verification: "unverified",
      });
      expect(
        (await getPatientActions("patient-fixture", "patient-fixture")).counts
          .input,
      ).toBe(0);
    } finally {
      dispose(context);
    }
  });

  it("rejects stale evidence before accepting a command and permits durable drafts without completing work", async () => {
    const context = await fixture();
    try {
      const issue = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues[0];
      if (!issue) throw new Error("missing_issue");
      const command = {
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: "stale",
        idempotencyKey: "stale",
        decision: {
          type: "condition",
          label: "Fixture",
          provenance: "personal_knowledge",
          reason: "fixture",
        },
      };
      await expect(resolvePatientAction(command)).rejects.toMatchObject({
        status: 409,
      });
      expect(
        await context.db.select().from(patientResolutionCommands),
      ).toHaveLength(0);
      expect(
        await resolvePatientAction({
          ...command,
          sourceFingerprint: issue.fingerprint,
          idempotencyKey: "draft",
          saveForLater: true,
          decision: { label: "unfinished" },
        }),
      ).toMatchObject({ state: "draft" });
      expect(
        (
          await getPatientActionDetails(
            command.patientId,
            command.actorId,
            issue.id,
          )
        ).draft,
      ).toMatchObject({
        revision: issue.revision,
        fingerprint: issue.fingerprint,
        decision: JSON.stringify({ label: "unfinished" }),
      });
      expect(
        (await getPatientActions("patient-fixture", "patient-fixture")).counts
          .input,
      ).toBe(1);
    } finally {
      dispose(context);
    }
  });

  it("identifies date-blocked records with or without a linked generic review task", async () => {
    const context = await fixture();
    const now = new Date();
    try {
      await context.db.insert(documents).values({
        id: "dated-record",
        patientId: "patient-fixture",
        title: "Lab report.jpg",
        storageKey: "lab.jpg",
        checksum: "lab",
        contentType: "image/jpeg",
        sizeBytes: 10,
        status: "manual_review",
        uploadedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(documentProcessingJobs).values({
        id: "date-job",
        patientId: "patient-fixture",
        documentId: "dated-record",
        jobType: "extraction",
        status: "needs_manual_review",
        queuedAt: now,
        updatedAt: now,
      });
      await context.db.insert(documentInsights).values({
        jobId: "date-job",
        patientId: "patient-fixture",
        documentId: "dated-record",
        insightMetadata: JSON.stringify({
          schemaVersion: 1,
          needsManualReview: true,
          manualReviewReason: "missing_clinical_dates",
        }),
        createdAt: now,
        updatedAt: now,
      });
      const check = async () => {
        const actions = await getPatientActions(
          "patient-fixture",
          "patient-fixture",
        );
        expect(
          actions.issues.find((issue) => issue.id === "document:dated-record"),
        ).toMatchObject({
          sourceDocumentTitle: "Lab report.jpg",
          reasonCode: "missing_clinical_dates",
        });
      };
      await check();
      await context.db.insert(clinicalReviewTasks).values({
        id: "date-task",
        reasonCode:
          "One or more clinical observations had no source-supported date; upload time was not substituted.",
        patientId: "patient-fixture",
        kind: "document_review",
        inputFingerprint: "dated-record",
        sourceDocumentId: "dated-record",
        policyVersion: "test",
        createdAt: now,
        updatedAt: now,
      });
      await check();
      await context.db
        .update(clinicalReviewTasks)
        .set({ status: "resolved" })
        .where(eq(clinicalReviewTasks.id, "date-task"));
      await context.db
        .update(documents)
        .set({ status: "failed" })
        .where(eq(documents.id, "dated-record"));
      const current = await getPatientActions(
        "patient-fixture",
        "patient-fixture",
      );
      expect(
        current.issues.filter((issue) => issue.id === "document:dated-record"),
      ).toMatchObject([{ kind: "failure", group: "service", canRetry: true }]);
    } finally {
      dispose(context);
    }
  });

  it("accepts structured document facts without a provider or a prior extraction and closes linked tasks", async () => {
    const context = await fixture();
    const now = new Date();
    try {
      await context.db.insert(documents).values({
        id: "record",
        patientId: "patient-fixture",
        title: "Fixture record",
        storageKey: "fixture.pdf",
        checksum: "fixture",
        contentType: "application/pdf",
        sizeBytes: 10,
        status: "manual_review",
        uploadedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(clinicalReviewTasks).values({
        id: "document-review",
        patientId: "patient-fixture",
        kind: "document_review",
        inputFingerprint: "record",
        policyVersion: "test",
        evidenceReferences: JSON.stringify(["record"]),
        createdAt: now,
        updatedAt: now,
      });
      const issue = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues.find((issue) => issue.id === "document:record");
      expect(issue?.sourceDocumentTitle).toBe("Fixture record");
      if (!issue) throw new Error("missing_document_issue");
      const result = await resolvePatientAction({
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        idempotencyKey: "document-choice",
        decision: {
          type: "document",
          markdown: "Fixture extracted record",
          facts: {
            diagnoses: ["Fixture disease"],
            treatments: [],
            medications: [],
            documentDate: null,
          },
          reason: "Confirmed against original",
        },
      });
      expect(result).toMatchObject({ state: "resuming" });
      expect(
        await context.db.query.documents.findFirst({
          where: eq(documents.id, "record"),
        }),
      ).toMatchObject({ status: "ready" });
      expect(
        await context.db.query.clinicalReviewTasks.findFirst({
          where: eq(clinicalReviewTasks.id, "document-review"),
        }),
      ).toMatchObject({ status: "resolved" });
      expect(
        (await context.db.select().from(documentEntities)).map(
          (entity) => entity.value,
        ),
      ).toContain("Fixture disease");
      expect(
        (await context.db.select().from(documentInsights))[0]?.insightMetadata,
      ).toContain("patient-confirmed");
      expect(
        (
          await getPatientActions("patient-fixture", "patient-fixture")
        ).issues.find((issue) => issue.id === "document:record")?.group,
      ).toBe("resolved");
    } finally {
      dispose(context);
    }
  });
  it("repairs interrupted dispatch and allows a later correction to supersede pending successor work", async () => {
    const context = await fixture();
    try {
      const initial = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues.find((issue) => issue.kind === "condition");
      if (!initial) throw new Error("missing_issue");
      const send = vi
        .spyOn(context.env.CASE_REFRESH_QUEUE!, "send")
        .mockRejectedValue(new Error("queue unavailable"));
      const first = await resolvePatientAction({
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: initial.id,
        expectedRevision: initial.revision,
        sourceFingerprint: initial.fingerprint,
        idempotencyKey: "interrupted",
        decision: {
          type: "condition",
          label: "First selection",
          provenance: "personal_knowledge",
          reason: "History",
        },
      });
      expect(first.state).toBe("saved_pending");
      expect(
        (
          await getPatientActions("patient-fixture", "patient-fixture")
        ).issues.some((issue) => issue.pendingApplication),
      ).toBe(true);
      send.mockRestore();
      expect(await resumePatientResolutionCommands()).toBe(1);
      expect(
        await context.db.select().from(patientConditionDecisions),
      ).toHaveLength(1);
      const earlierItems = (
        await context.db.select().from(caseRefreshItems)
      ).filter((item) => item.refreshId !== "refresh");
      expect(earlierItems).toHaveLength(3);
      const resolved = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues.find((issue) => issue.id === initial.id);
      expect(resolved).toMatchObject({ group: "resolved", canResolve: true });
      if (!resolved) throw new Error("missing_resolved_issue");
      const correction = await resolvePatientAction({
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: resolved.id,
        expectedRevision: resolved.revision,
        sourceFingerprint: resolved.fingerprint,
        idempotencyKey: "correction",
        decision: {
          type: "condition",
          label: "Corrected selection",
          provenance: "personal_knowledge",
          reason: "Corrected history",
        },
      });
      expect(correction.state).toBe("resuming");
      const decisions = await context.db
        .select()
        .from(patientConditionDecisions);
      expect(decisions).toHaveLength(2);
      expect(
        decisions.find((decision) => decision.label === "Corrected selection")
          ?.supersedesDecisionId,
      ).toBe(first.commandId);
      const items = await context.db.select().from(caseRefreshItems);
      for (const item of earlierItems)
        expect(items.find((next) => next.id === item.id)?.status).toBe(
          "canceled",
        );
      expect(
        items.find((item) => item.workType === "molecular_tumor_board")?.status,
      ).toBe("failed");
      expect(await resumePatientResolutionCommands()).toBe(0);
    } finally {
      dispose(context);
    }
  });

  it("excludes skipped dependent work and leaves failed siblings unchanged", async () => {
    const context = await fixture();
    try {
      const issue = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues.find((issue) => issue.kind === "condition");
      if (!issue) throw new Error("missing_issue");
      expect(
        await resolvePatientAction({
          patientId: "patient-fixture",
          actorId: "patient-fixture",
          issueId: issue.id,
          expectedRevision: issue.revision,
          sourceFingerprint: issue.fingerprint,
          idempotencyKey: "skip",
          decision: {
            type: "exclude",
            reason: "I choose to skip these analyses",
          },
        }),
      ).toMatchObject({ state: "resuming" });
      const items = await context.db.select().from(caseRefreshItems);
      expect(
        items
          .filter((item) => issue.affectedWork.includes(item.workType))
          .every((item) => item.status === "excluded"),
      ).toBe(true);
      expect(
        items
          .filter((item) => !issue.affectedWork.includes(item.workType))
          .every((item) => item.status === "failed"),
      ).toBe(true);
      expect(await context.db.select().from(caseRefreshes)).toHaveLength(1);
      expect(
        await context.db.select().from(patientConditionDecisions),
      ).toHaveLength(0);
    } finally {
      dispose(context);
    }
  });
  it.each([false, true])(
    "supersedes queued execution but preserves already claimed work (claimed=%s)",
    async (claimed) => {
      const context = await fixture();
      try {
        const now = new Date();
        await context.db.insert(llmJobs).values({
          id: "old-job",
          worker: "document",
          jobType: "fixture",
          patientId: "patient-fixture",
          refreshItemId: "item:guideline_recommendation",
          status: claimed ? "processing" : "queued",
          attempt: claimed ? 1 : 0,
          availableAt: now,
          queuedAt: now,
          createdAt: now,
          updatedAt: now,
        });
        await context.db
          .update(caseRefreshItems)
          .set({ status: "queued", canonicalJobId: "old-job" })
          .where(eq(caseRefreshItems.id, "item:guideline_recommendation"));
        const issue = (
          await getPatientActions("patient-fixture", "patient-fixture")
        ).issues.find((issue) => issue.kind === "condition");
        if (!issue) throw new Error("missing_issue");
        expect(
          await resolvePatientAction({
            patientId: "patient-fixture",
            actorId: "patient-fixture",
            issueId: issue.id,
            expectedRevision: issue.revision,
            sourceFingerprint: issue.fingerprint,
            idempotencyKey: "queued-correction",
            decision: {
              type: "condition",
              label: "Confirmed selection",
              provenance: "personal_knowledge",
              reason: "History",
            },
          }),
        ).toMatchObject({ state: "resuming" });
        const result = await claimLlmJob(context.db, {
          jobId: "old-job",
          worker: "document",
          traceId: "old-delivery",
          leaseMs: 60_000,
        });
        expect(result?.kind).toBe("not-claimable");
        expect(
          await context.db.query.llmJobs.findFirst({
            where: eq(llmJobs.id, "old-job"),
          }),
        ).toMatchObject({
          status: claimed ? "processing" : "canceled",
          attempt: claimed ? 1 : 0,
        });
        expect(
          await context.db.query.caseRefreshItems.findFirst({
            where: eq(caseRefreshItems.id, "item:guideline_recommendation"),
          }),
        ).toMatchObject({ status: claimed ? "queued" : "canceled" });
      } finally {
        dispose(context);
      }
    },
  );
  it("retries every PDF family using the precise timestamp of legacy D1 rows", async () => {
    const context = await fixture();
    const patientId = "patient-fixture";
    const updated = new Date("2026-01-02T03:04:05.123Z");
    const storedMillis = sql`${updated.getTime()}`;
    const shared = {
      patientId,
      status: "completed" as const,
      createdAt: updated,
      updatedAt: storedMillis,
    };
    try {
      await context.db.insert(guidelineAnalysisRuns).values({
        ...shared,
        id: "guideline",
        guidelineId: "guideline",
        snapshotId: "snapshot",
        contextHash: "legacy-guideline",
        analysis: "{}",
        model: "test",
        pdfKey: "failed",
        generatedAt: updated,
      });
      await context.db.insert(secondOpinionReports).values({
        ...shared,
        id: "second-report",
        analysisRunId: "guideline",
        guidelineId: "guideline",
        contextHash: "legacy-second",
        report: JSON.stringify(
          createFallbackSecondOpinionReport({
            executiveSummary: "Synthetic historical summary",
            diagnosticCertaintyExplanation: "Limited",
            diagnosticQuality: "Limited",
            treatmentAssessment: "Limited",
            alignmentWithStandards: "Limited",
            candidAssessment: "Not included in the patient view",
          }),
        ),
        model: "test",
        pdfKey: "failed",
        generatedAt: updated,
      });
      await context.db.insert(deepSearchReports).values({
        ...shared,
        id: "deep-report",
        userQuery: "fixture",
        completedAt: updated,
      });
      await context.db.insert(molecularTumorBoardReports).values({
        ...shared,
        id: "mtb-report",
        pathologyDocumentId: "pathology",
        genomicsDocumentId: "genomics",
        inputHash: "mtb-input",
        agent: "test",
        pdfKey: "failed",
        metadata: JSON.stringify({ groundingStatus: "verified" }),
        completedAt: updated,
      });
      await context.db.insert(trialMatchingJobs).values({
        ...shared,
        id: "trial-report",
        requestedBy: patientId,
        snapshotId: "snapshot",
        contextHash: "trial-input",
        completedAt: updated,
        updatedAt: new Date(updated.getTime() - 1000),
      });
      await context.db.insert(trialSearchPdfs).values({
        id: "trial-report",
        patientId,
        contextHash: "trial-input",
        pdfKey: "failed",
        matchCount: 0,
        createdAt: storedMillis,
      });

      const records = await getOutstandingPatientPdfs(
        [patientId],
        new Date(updated.getTime() + 300_000),
      );
      expect(records.map((row) => row.reportType).sort()).toEqual([
        "deep-search",
        "guideline",
        "mtb",
        "second-opinion",
        "trial-search",
      ]);
      expect(
        records.every((record) => record.updatedAt === updated.toISOString()),
      ).toBe(true);
      const actions = (
        await getPatientActions(patientId, patientId)
      ).issues.filter((issue) => issue.id.startsWith("pdf:"));
      expect(actions).toHaveLength(5);
      for (const action of actions) {
        await expect(
          retryPatientAction({
            patientId,
            actorId: patientId,
            issueId: action.id,
            expectedRevision: action.revision,
            sourceFingerprint: action.fingerprint,
            idempotencyKey: `legacy:${action.id}`,
          }),
        ).resolves.toMatchObject({ state: "resuming" });
      }
      expect(context.queues.pdf.drain()).toHaveLength(5);
    } finally {
      dispose(context);
    }
  });
  it("provides durable free PDF recovery through the shared action list", async () => {
    const context = await fixture();
    try {
      const old = new Date(Date.now() - 600_000);
      await context.db.insert(deepSearchReports).values({
        id: "pdf-report",
        patientId: "patient-fixture",
        userQuery: "Synthetic fixture",
        status: "completed",
        pdfKey: "failed",
        createdAt: old,
        updatedAt: old,
      });
      const issue = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues.find((issue) => issue.id === "pdf:deep-search:pdf-report");
      expect(issue).toMatchObject({ kind: "failure", canRetry: true, cost: 0 });
      if (!issue) throw new Error("missing_pdf_issue");
      const request = {
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        idempotencyKey: "pdf-retry",
      };
      const send = vi.spyOn(context.env.PDF_QUEUE!, "send");
      expect(await retryPatientAction(request)).toMatchObject({
        state: "resuming",
      });
      expect(await retryPatientAction(request)).toMatchObject({
        state: "resuming",
      });
      expect(send).toHaveBeenCalledTimes(1);
      expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(0);
      expect(
        await context.db.select().from(patientResolutionCommands),
      ).toHaveLength(1);
      await expect(
        retryPatientAction({ ...request, idempotencyKey: "second-pdf-retry" }),
      ).rejects.toMatchObject({ status: 429 });
      send.mockRestore();
    } finally {
      dispose(context);
    }
  });
  it("snapshot reconciliation does not revive failed siblings or excluded historical artifacts", async () => {
    const context = await fixture();
    try {
      for (const [id, family, currentness] of [
        ["failed-state", "trial_candidate_assessment", "failed"],
        ["excluded-state", "molecular_tumor_board", "excluded"],
      ] as const)
        await context.db.insert(patientAnalysisState).values({
          id,
          patientId: "patient-fixture",
          reportFamily: family,
          currentness,
          artifactId: `historical:${id}`,
          snapshotId: "snapshot",
          releaseSetId: "release",
          updatedAt: new Date(),
        });
      const issue = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues.find((issue) => issue.kind === "condition");
      if (!issue) throw new Error("missing_issue");
      await resolvePatientAction({
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        idempotencyKey: "drift-test",
        decision: {
          type: "condition",
          label: "Synthetic confirmed condition",
          provenance: "personal_knowledge",
          reason: "Known synthetic history",
        },
      });
      const snapshot = (
        await context.db.select().from(patientContextSnapshots)
      ).find((snapshot) => snapshot.id !== "snapshot");
      if (!snapshot) throw new Error("missing_snapshot");
      await processCaseRefreshMessage(context.env, {
        version: 1,
        type: "snapshot_changed",
        changedInsightIds: [],
        eventId: "snapshot-drift",
        patientId: "patient-fixture",
        previousSnapshotId: "snapshot",
        currentSnapshotId: snapshot.id,
        occurredAt: Date.now(),
      });
      expect(
        await context.db.query.patientAnalysisState.findFirst({
          where: eq(patientAnalysisState.id, "failed-state"),
        }),
      ).toMatchObject({
        currentness: "failed",
        artifactId: "historical:failed-state",
      });
      expect(
        await context.db.query.patientAnalysisState.findFirst({
          where: eq(patientAnalysisState.id, "excluded-state"),
        }),
      ).toMatchObject({
        currentness: "excluded",
        artifactId: "historical:excluded-state",
      });
      expect(await context.db.select().from(caseRefreshes)).toHaveLength(2);
      await context.db
        .update(patientAnalysisState)
        .set({
          currentness: "current",
          artifactId: "current-guidance",
          snapshotId: snapshot.id,
        })
        .where(
          eq(patientAnalysisState.reportFamily, "guideline_recommendation"),
        );
      await processCaseRefreshMessage(context.env, {
        version: 1,
        type: "snapshot_changed",
        changedInsightIds: [],
        eventId: "stale-snapshot-event",
        patientId: "patient-fixture",
        previousSnapshotId: null,
        currentSnapshotId: "snapshot",
        occurredAt: Date.now(),
      });
      expect(await context.db.select().from(caseRefreshes)).toHaveLength(2);
    } finally {
      dispose(context);
    }
  });
  it("keeps an unchanged confirmed condition without another snapshot or execution", async () => {
    const context = await fixture();
    try {
      const select = async (key: string) => {
        const issue = (
          await getPatientActions("patient-fixture", "patient-fixture")
        ).issues.find((issue) => issue.kind === "condition");
        if (!issue) throw new Error("missing_issue");
        return resolvePatientAction({
          patientId: "patient-fixture",
          actorId: "patient-fixture",
          issueId: issue.id,
          expectedRevision: issue.revision,
          sourceFingerprint: issue.fingerprint,
          idempotencyKey: key,
          decision: {
            type: "condition",
            label: "Same condition",
            provenance: "personal_knowledge",
            reason: "Confirmed",
          },
        });
      };
      expect((await select("first")).state).toBe("resuming");
      const refreshes = await context.db.select().from(caseRefreshes);
      const snapshots = await context.db.select().from(patientContextSnapshots);
      expect((await select("same-again")).state).toBe("saved");
      expect(
        await context.db.select().from(patientConditionDecisions),
      ).toHaveLength(1);
      expect(await context.db.select().from(caseRefreshes)).toHaveLength(
        refreshes.length,
      );
      expect(
        await context.db.select().from(patientContextSnapshots),
      ).toHaveLength(snapshots.length);
    } finally {
      dispose(context);
    }
  });

  it("versions ready record corrections and preserves failed extraction jobs, earlier artifacts and undated facts", async () => {
    const context = await fixture();
    const now = new Date();
    try {
      await context.db.insert(documents).values({
        id: "versioned-record",
        patientId: "patient-fixture",
        title: "Fixture",
        storageKey: "versioned.pdf",
        checksum: "v",
        contentType: "application/pdf",
        sizeBytes: 10,
        status: "manual_review",
        uploadedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(documentProcessingJobs).values({
        id: "failed-extraction",
        patientId: "patient-fixture",
        documentId: "versioned-record",
        jobType: "extraction",
        status: "failed",
        lastError: "retained_failure",
        queuedAt: now,
        updatedAt: now,
      });
      await context.env.R2.put("earlier.md", "Earlier original evidence");
      await context.db.insert(documentInsights).values({
        jobId: "failed-extraction",
        patientId: "patient-fixture",
        documentId: "versioned-record",
        summary: "Earlier summary",
        markdownStorageKey: "earlier.md",
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(clinicalReviewTasks).values({
        id: "versioned-review",
        patientId: "patient-fixture",
        kind: "document_review",
        inputFingerprint: "versioned-record",
        sourceDocumentId: "versioned-record",
        policyVersion: "test",
        createdAt: now,
        updatedAt: now,
      });
      const save = async (label: string, key: string) => {
        const issue = (
          await getPatientActions("patient-fixture", "patient-fixture")
        ).issues.find((issue) => issue.id === "document:versioned-record");
        if (!issue) throw new Error("missing_issue");
        expect(issue.canResolve).toBe(true);
        return resolvePatientAction({
          patientId: "patient-fixture",
          actorId: "patient-fixture",
          issueId: issue.id,
          expectedRevision: issue.revision,
          sourceFingerprint: issue.fingerprint,
          idempotencyKey: key,
          decision: {
            type: "document",
            markdown: label,
            facts: {
              diagnoses: [label],
              treatments: [],
              medications: [],
              documentDate: null,
              labResults: [
                {
                  type: "qualitative",
                  name: "EGFR",
                  value: "not detected",
                  observedAt: "",
                },
              ],
              timelineEvents: [
                {
                  eventType: "test",
                  eventDate: "",
                  title: "Undated event",
                  description: "Confirmed event with unknown date",
                },
              ],
            },
            reason: "Reviewed source",
          },
        });
      };
      const first = await save("First manual diagnosis", "manual-first");
      expect(first.state).toBe("resuming");
      const firstInsight = await context.db.query.documentInsights.findFirst({
        where: eq(documentInsights.jobId, `manual:${first.commandId}`),
      });
      const second = await save(
        "Corrected manual diagnosis",
        "manual-correction",
      );
      expect(second.state).toBe("resuming");
      expect(
        await context.db.query.documentProcessingJobs.findFirst({
          where: eq(documentProcessingJobs.id, "failed-extraction"),
        }),
      ).toMatchObject({ status: "failed", lastError: "retained_failure" });
      expect(await (await context.env.R2.get("earlier.md"))?.text()).toBe(
        "Earlier original evidence",
      );
      expect(
        await (
          await context.env.R2.get(firstInsight?.markdownStorageKey ?? "")
        )?.text(),
      ).toContain("Diagnosis: First manual diagnosis");
      expect(
        await context.db.query.documents.findFirst({
          where: eq(documents.id, "versioned-record"),
        }),
      ).toMatchObject({ statusVersion: 2, status: "ready" });
      expect(await context.db.select().from(biomarkerResults)).toEqual([
        expect.objectContaining({
          observedAt: "",
          observedAtConfidence: "unknown",
        }),
      ]);
      expect(await context.db.select().from(timelineEvents)).toEqual([
        expect.objectContaining({
          eventDate: "",
          eventDateConfidence: "unknown",
        }),
      ]);
      const details = await getPatientActionDetails(
        "patient-fixture",
        "patient-fixture",
        "document:versioned-record",
      );
      expect(details.evidence[0]?.sourceJobId).toBe(
        `manual:${second.commandId}`,
      );
      expect(details.evidence[0]?.text).toContain(
        "Diagnosis: Corrected manual diagnosis",
      );
      expect(await context.db.select().from(documentAuditEntries)).toHaveLength(
        2,
      );
      await resolvePatientAction({
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: details.issue.id,
        expectedRevision: details.issue.revision,
        sourceFingerprint: details.issue.fingerprint,
        idempotencyKey: "exclude-corrected-record",
        decision: { type: "exclude", reason: "Record no longer applicable" },
      });
      expect(
        await context.db.query.clinicalReviewTasks.findFirst({
          where: eq(clinicalReviewTasks.id, "versioned-review"),
        }),
      ).toMatchObject({
        status: "excluded",
        reviewerAuthority: "patient-confirmed",
      });
      expect(
        (
          await getPatientActions("patient-fixture", "patient-fixture")
        ).issues.find((issue) => issue.id === "document:versioned-record"),
      ).toMatchObject({ group: "resolved", excluded: true });
    } finally {
      dispose(context);
    }
  });
});
