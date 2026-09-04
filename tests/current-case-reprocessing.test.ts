import { describe, expect, it, vi } from "vitest";
import {
  retryFailedDocumentsBatch,
  runCurrentCaseReprocessingBatch,
} from "~/lib/services/current-case-reprocessing.server";
import { caseReprocessingTokenMatches } from "~/routes/api/internal.case-reprocessing";

describe("current case reprocessing", () => {
  it("starts an idempotent latest-version run and skips existing work", async () => {
    const startRun = vi.fn(async () => ({
      success: true as const,
      runId: "replacement-run",
      startedTools: [],
      skippedTools: [],
    }));
    const report = await runCurrentCaseReprocessingBatch(
      {} as Env,
      {
        write: true,
        batchId: "refresh-20260904",
        adminUserId: "admin-1",
        limit: 5,
      },
      {
        adminExists: vi.fn(async () => true),
        listCandidates: vi.fn(async () => [
          { patientId: "patient-1", preferredLanguage: "en" },
          { patientId: "patient-2", preferredLanguage: "zh" },
        ]),
        existingRunStatus: vi.fn(async (runId) =>
          runId.endsWith("patient-1") ? "completed" : null,
        ),
        startRun,
      },
    );

    expect(report).toMatchObject({
      candidateCount: 2,
      startedCount: 1,
      alreadyScheduledCount: 1,
      retryableFailureCount: 0,
      nextCursor: null,
    });
    expect(startRun).toHaveBeenCalledWith(
      { patientId: "patient-2", preferredLanguage: "zh" },
      {
        adminUserId: "admin-1",
        recoverySourceId: "case-refresh:refresh-20260904:patient-2",
      },
      {},
    );
  });

  it("separates ambiguous cases from retryable failures", async () => {
    const startRun = vi
      .fn()
      .mockResolvedValueOnce({
        success: false,
        error: "primary_condition_ambiguous",
        patientSnapshotId: "snapshot-1",
        conditionCandidates: [],
      })
      .mockRejectedValueOnce(new Error("service unavailable"));
    const report = await runCurrentCaseReprocessingBatch(
      {} as Env,
      {
        write: true,
        batchId: "refresh-20260904",
        adminUserId: "admin-1",
      },
      {
        adminExists: vi.fn(async () => true),
        listCandidates: vi.fn(async () => [
          { patientId: "patient-1", preferredLanguage: null },
          { patientId: "patient-2", preferredLanguage: null },
        ]),
        existingRunStatus: vi.fn(async () => null),
        startRun,
      },
    );

    expect(report).toMatchObject({
      ambiguousCount: 1,
      retryableFailureCount: 1,
      issues: [
        {
          patientId: "patient-1",
          code: "primary_condition_ambiguous",
        },
        {
          patientId: "patient-2",
          code: "case_reprocessing_start_failed",
        },
      ],
    });
  });

  it("uses fixed-size hashes for maintenance token comparison", async () => {
    await expect(
      caseReprocessingTokenMatches("token-value", "token-value"),
    ).resolves.toBe(true);
    await expect(
      caseReprocessingTokenMatches("wrong", "token-value"),
    ).resolves.toBe(false);
    await expect(
      caseReprocessingTokenMatches(null, "token-value"),
    ).resolves.toBe(false);
  });

  it("retries only the bounded failed-document candidates", async () => {
    const retryDocument = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("queue unavailable"));
    const report = await retryFailedDocumentsBatch(
      {} as Env,
      {
        write: true,
        batchId: "document-refresh-20260904",
        adminUserId: "admin-1",
        limit: 2,
      },
      {
        adminExists: vi.fn(async () => true),
        listCandidates: vi.fn(async () => [
          {
            documentId: "document-1",
            patientId: "patient-1",
            language: "en",
          },
          {
            documentId: "document-2",
            patientId: "patient-1",
            language: "en",
          },
        ]),
        retryDocument,
      },
    );

    expect(report).toMatchObject({
      candidateCount: 2,
      startedCount: 1,
      retryableFailureCount: 1,
      nextCursor: "document-2",
      issues: [{ patientId: "patient-1", code: "document_retry_start_failed" }],
    });
    expect(retryDocument).toHaveBeenCalledTimes(2);
  });
});
