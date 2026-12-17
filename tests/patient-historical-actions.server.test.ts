import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  analysisArtifactProvenance,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  deepSearchReports,
  jobPaymentRecords,
  llmJobs,
  patientProfiles,
} from "~/lib/database/schema";
import { getPatientActions } from "~/lib/services/patient-action-queries.server";
import { resolvePatientAction } from "~/lib/services/patient-action-resolution.server";
import { dispose, fixture } from "./utils/patient-actions-fixture";

describe("historical patient actions", () => {
  it("regenerates historical research from current records without changing its authorized scope or old report", async () => {
    const context = await fixture();
    Object.assign(context.env, {
      GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true",
    });
    const now = new Date();
    try {
      await context.db.insert(deepSearchReports).values({
        id: "old-research",
        patientId: "patient-fixture",
        userQuery: "Synthetic lung cancer research query",
        totalRounds: 2,
        status: "completed",
        fullReport: "Earlier report",
        pdfKey: "earlier.pdf",
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(analysisArtifactProvenance).values({
        id: "legacy-provenance",
        patientId: "patient-fixture",
        reportFamily: "deep_search",
        artifactKind: "deep_search_report",
        artifactId: "old-research",
        model: "legacy",
        promptVersion: 1,
        schemaVersion: 1,
        policyVersion: "legacy",
        generatedAt: now,
        createdAt: now,
      });
      await context.db.insert(clinicalReviewTasks).values({
        id: "legacy-review",
        patientId: "patient-fixture",
        kind: "migration_ambiguity",
        inputFingerprint: "legacy-provenance",
        policyVersion: "test",
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(patientProfiles).values({
        patientId: "patient-fixture",
        primaryDiagnosis: "Current synthetic condition",
        createdAt: now,
        updatedAt: now,
      });
      const issue = (
        await getPatientActions("patient-fixture", "patient-fixture")
      ).issues.find((issue) => issue.id === "review:legacy-review");
      if (!issue) throw new Error("missing_issue");
      const input = {
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        idempotencyKey: "historical-research",
        decision: { type: "regenerate", reason: "Use current records" },
      };
      const result = await resolvePatientAction(input);
      expect(result.state).toBe("resuming");
      expect(await resolvePatientAction(input)).toEqual(result);
      expect(await context.db.select().from(deepSearchReports)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: "old-research",
            fullReport: "Earlier report",
            pdfKey: "earlier.pdf",
            status: "completed",
          }),
          expect.objectContaining({
            id: result.commandId,
            userQuery: "Synthetic lung cancer research query",
            totalRounds: 2,
            status: "queued",
          }),
        ]),
      );
      expect(
        await context.db.query.jobPaymentRecords.findFirst({
          where: eq(jobPaymentRecords.jobId, result.commandId),
        }),
      ).toMatchObject({ creditsCharged: 0, paymentStatus: "free_upgrade" });
      const job = await context.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, result.commandId),
      });
      expect(job).toMatchObject({ worker: "deep-search", status: "queued" });
      expect(JSON.parse(job?.payload ?? "{}").analysisLineage).toMatchObject({
        patientId: "patient-fixture",
        sources: [],
      });
      expect(
        await context.db.query.clinicalReviewTasks.findFirst({
          where: eq(clinicalReviewTasks.id, "legacy-review"),
        }),
      ).toMatchObject({ status: "resolved" });
    } finally {
      dispose(context);
    }
  });
});

it("retains a historical report without cancelling independently authorized current work", async () => {
  const context = await fixture();
  const now = new Date();
  try {
    await context.db.insert(deepSearchReports).values({
      id: "retain-research",
      patientId: "patient-fixture",
      userQuery: "Existing",
      status: "completed",
      fullReport: "Historical",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(analysisArtifactProvenance).values({
      id: "retain-provenance",
      patientId: "patient-fixture",
      reportFamily: "guideline_recommendation",
      artifactKind: "legacy_report",
      artifactId: "retain-research",
      model: "legacy",
      promptVersion: 1,
      schemaVersion: 1,
      policyVersion: "legacy",
      generatedAt: now,
      createdAt: now,
    });
    await context.db.insert(clinicalReviewTasks).values({
      id: "retain-task",
      patientId: "patient-fixture",
      kind: "migration_ambiguity",
      inputFingerprint: "retain-provenance",
      policyVersion: "test",
      createdAt: now,
      updatedAt: now,
    });
    const issue = (
      await getPatientActions("patient-fixture", "patient-fixture")
    ).issues.find((issue) => issue.id === "review:retain-task");
    if (!issue) throw new Error("missing_issue");
    const before = await context.db.select().from(caseRefreshItems);
    const result = await resolvePatientAction({
      patientId: "patient-fixture",
      actorId: "patient-fixture",
      issueId: issue.id,
      expectedRevision: issue.revision,
      sourceFingerprint: issue.fingerprint,
      idempotencyKey: "retain-only",
      decision: { type: "historical_only", reason: "Retain for history" },
    });
    expect(result.state).toBe("saved");
    expect(await context.db.select().from(caseRefreshItems)).toEqual(before);
    expect(await context.db.select().from(caseRefreshes)).toHaveLength(1);
  } finally {
    dispose(context);
  }
});
