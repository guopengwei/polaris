import { processCaseRefreshMessage } from "@workers/case-refresh/orchestrator";
import type { Env } from "@workers/shared/bindings";
import { claimLlmJob } from "@workers/shared/llm-jobs/runtime";
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import {
  caseRefreshDependencies,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  deepSearchReports,
  documentEntities,
  documentInsights,
  documents,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientConditionDecisions,
  patientContextSnapshots,
  patientResolutionCommands,
  patientResolutionPhases,
  releaseActivations,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import {
  getPatientActions,
  resolvePatientAction,
  resumePatientResolutionCommands,
  retryPatientAction,
} from "~/lib/services/patient-actions.server";
import { constructPatientEvidenceManifest } from "~/lib/trial-candidate-assessment/patient-evidence-manifest.server";
import { createTestContext } from "./utils/test-env";

async function fixture() {
  const context = await createTestContext({ seed: false });
  (
    globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
  ).__CLOUDFLARE_ENV__ = context.env;
  const now = new Date();
  await context.db.insert(user).values({
    id: "patient-fixture",
    name: "Fixture",
    email: "patient@example.invalid",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseSets).values({
    id: "release",
    gitSha: "test",
    lockfileDigest: "test",
    migrationHighWaterMark: "0073",
    manifestDigest: "test",
    status: "active",
    activatedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseActivations).values({
    id: "active",
    activatedBy: "patient-fixture",
    activatedAt: now,
    activeReleaseSetId: "release",
    revision: 1,
    updatedAt: now,
  });
  for (const family of CASE_REFRESH_WORK_TYPES)
    await context.db.insert(releaseContracts).values({
      id: `contract:${family}`,
      releaseSetId: "release",
      reportFamily: family,
      model: "gemini-3.8-flash",
      promptVersion: 1,
      schemaVersion: 1,
      policyVersion: "test",
      requiresPdf: family !== "guideline_recommendation",
      createdAt: now,
    });
  await context.db.insert(patientContextSnapshots).values({
    id: "snapshot",
    patientId: "patient-fixture",
    snapshotLevel: "patient-fixture",
    schemaVersion: 3,
    inputHash: "initial",
    summary: "fixture",
    documentCount: 0,
    generatedAt: now,
    createdAt: now,
    lastAccessedAt: now,
  });
  await context.db.insert(caseRefreshes).values({
    id: "refresh",
    patientId: "patient-fixture",
    actorKind: "user",
    actorId: "patient-fixture",
    billingOwnerId: "patient-fixture",
    trigger: "user_request",
    idempotencyKey: "initial",
    snapshotId: "snapshot",
    releaseSetId: "release",
    policyVersion: "test",
    status: "waiting_for_review",
    createdAt: now,
    updatedAt: now,
  });
  for (const [sequence, workType] of CASE_REFRESH_WORK_TYPES.entries())
    await context.db.insert(caseRefreshItems).values({
      id: `item:${workType}`,
      refreshId: "refresh",
      sequence,
      workType,
      status:
        sequence === 0
          ? "review_required"
          : sequence < 3
            ? "blocked"
            : "failed",
      admissionWeight: 1,
      createdAt: now,
      updatedAt: now,
    });
  for (const [itemId, prerequisiteItemId] of [
    ["item:guideline_analysis", "item:guideline_recommendation"],
    ["item:second_opinion", "item:guideline_analysis"],
  ] as const)
    await context.db.insert(caseRefreshDependencies).values({
      id: crypto.randomUUID(),
      refreshId: "refresh",
      itemId,
      prerequisiteItemId,
      createdAt: now,
    });
  await context.db.insert(clinicalReviewTasks).values({
    id: "condition-review",
    patientId: "patient-fixture",
    refreshId: "refresh",
    refreshItemId: "item:guideline_recommendation",
    kind: "missing_condition_evidence",
    inputFingerprint: "snapshot:condition",
    policyVersion: "test",
    createdAt: now,
    updatedAt: now,
  });
  return context;
}
function dispose(context: Awaited<ReturnType<typeof fixture>>) {
  delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
    .__CLOUDFLARE_ENV__;
  context.dispose();
}

describe("guided patient actions", () => {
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
        (await getPatientActions("patient-fixture", "patient-fixture")).counts
          .input,
      ).toBe(1);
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
});
