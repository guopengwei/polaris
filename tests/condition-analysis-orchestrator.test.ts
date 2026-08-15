import { describe, expect, it } from "vitest";
import {
  createInMemoryConditionAnalysisOrchestrator,
  InMemoryAnalysisDispatchAdapter,
  InMemoryJobTransitionSink,
  type JobTransitionEventV1,
} from "~/lib/services/condition-analysis-orchestrator";

const startedAt = new Date("2026-08-14T12:00:00.000Z");

function event(
  input: Partial<JobTransitionEventV1> &
    Pick<JobTransitionEventV1, "jobId" | "state" | "worker">,
): JobTransitionEventV1 {
  return {
    eventId: crypto.randomUUID(),
    phase: "analysis",
    attempt: 1,
    maximumAttempts: 3,
    nextRetryAt: null,
    resultReference: null,
    sanitizedErrorCode: null,
    occurredAt: startedAt.toISOString(),
    ...input,
  };
}

describe("ConditionAnalysisOrchestrator", () => {
  it("dispatches independent roots from one snapshot and gates second opinion on guideline analysis", async () => {
    const transitions = new InMemoryJobTransitionSink();
    const dispatches = new InMemoryAnalysisDispatchAdapter();
    const orchestrator = createInMemoryConditionAnalysisOrchestrator({
      dispatches,
      transitions,
      now: () => startedAt,
    });

    const started = await orchestrator.start({
      patientId: "patient-1",
      requestedBy: "caregiver-1",
      billingUserId: "caregiver-1",
      patientSnapshotId: "snapshot-1",
      patientSnapshotHash: "sha256:snapshot-1",
      conditionKey: "nsclc",
      conditionLabel: "Non-small cell lung cancer",
      pathologySourceAvailable: true,
      genomicsSourceAvailable: true,
    });

    expect(started.reservedReports.sort()).toEqual(
      [
        "guidelineAnalysis",
        "molecularTumorBoard",
        "secondOpinion",
        "trials",
      ].sort(),
    );
    expect(started.dispatchedReports.sort()).toEqual(
      ["guidelineRecommendation", "molecularTumorBoard", "trials"].sort(),
    );

    let snapshot = await orchestrator.getSnapshot(started.runId);
    const analysis = snapshot.reports.find(
      (report) => report.kind === "guidelineAnalysis",
    );
    const opinion = snapshot.reports.find(
      (report) => report.kind === "secondOpinion",
    );
    expect(analysis?.status).toBe("waiting");
    expect(opinion?.status).toBe("waiting");
    expect(snapshot.reports).toHaveLength(4);

    const recommendation = dispatches.jobs.find(
      (job) => job.kind === "guidelineRecommendation",
    );

    await orchestrator.accept(
      event({
        jobId: recommendation?.jobId ?? "",
        worker: "guideline",
        state: "completed",
        resultReference: "guideline:nccn-nsclc",
      }),
    );
    snapshot = await orchestrator.getSnapshot(started.runId);
    expect(
      snapshot.reports.find((report) => report.kind === "guidelineAnalysis")
        ?.status,
    ).toBe("running");
    expect(
      snapshot.reports.find((report) => report.kind === "secondOpinion")
        ?.status,
    ).toBe("waiting");

    const dispatchedAnalysis = dispatches.jobs.find(
      (job) => job.kind === "guidelineAnalysis",
    );
    await orchestrator.accept(
      event({
        jobId: dispatchedAnalysis?.jobId ?? "",
        worker: "guideline",
        state: "completed",
        resultReference: "report:guideline-1",
      }),
    );

    snapshot = await orchestrator.getSnapshot(started.runId);
    expect(
      snapshot.reports.find((report) => report.kind === "secondOpinion")
        ?.status,
    ).toBe("running");
    expect(transitions.events).toEqual([]);
  });

  it("continues independent branches and skips only descendants of a failed prerequisite", async () => {
    const dispatches = new InMemoryAnalysisDispatchAdapter();
    const orchestrator = createInMemoryConditionAnalysisOrchestrator({
      dispatches,
      now: () => startedAt,
    });
    const started = await orchestrator.start({
      patientId: "patient-2",
      requestedBy: "caregiver-1",
      billingUserId: "caregiver-1",
      patientSnapshotId: "snapshot-2",
      patientSnapshotHash: "sha256:snapshot-2",
      conditionKey: "crc",
      conditionLabel: "Colorectal cancer",
      pathologySourceAvailable: false,
      genomicsSourceAvailable: false,
    });
    const recommendation = dispatches.jobs.find(
      (job) => job.kind === "guidelineRecommendation",
    );
    const trials = dispatches.jobs.find((job) => job.kind === "trials");

    await orchestrator.accept(
      event({
        eventId: "recommendation-failed",
        jobId: recommendation?.jobId ?? "",
        worker: "guideline",
        state: "failed",
        sanitizedErrorCode: "structured_output_invalid",
      }),
    );
    await orchestrator.accept(
      event({
        eventId: "recommendation-failed",
        jobId: recommendation?.jobId ?? "",
        worker: "guideline",
        state: "failed",
        sanitizedErrorCode: "structured_output_invalid",
      }),
    );

    const snapshot = await orchestrator.getSnapshot(started.runId);
    expect(
      snapshot.reports.find((report) => report.kind === "guidelineAnalysis")
        ?.status,
    ).toBe("skipped");
    expect(
      snapshot.reports.find((report) => report.kind === "secondOpinion")
        ?.status,
    ).toBe("skipped");
    expect(
      snapshot.reports.find((report) => report.kind === "trials")?.status,
    ).toBe("running");
    expect(trials?.patientSnapshotHash).toBe("sha256:snapshot-2");
  });

  it("shows attempt count only while retrying and rejects divergent budgets", async () => {
    const dispatches = new InMemoryAnalysisDispatchAdapter();
    const orchestrator = createInMemoryConditionAnalysisOrchestrator({
      dispatches,
      now: () => startedAt,
    });
    const started = await orchestrator.start({
      patientId: "patient-3",
      requestedBy: "caregiver-1",
      billingUserId: "caregiver-1",
      patientSnapshotId: "snapshot-3",
      patientSnapshotHash: "sha256:snapshot-3",
      conditionKey: "melanoma",
      conditionLabel: "Melanoma",
      pathologySourceAvailable: false,
      genomicsSourceAvailable: false,
    });
    const trials = dispatches.jobs.find((job) => job.kind === "trials");
    await orchestrator.accept(
      event({
        jobId: trials?.jobId ?? "",
        worker: "trial-matcher",
        state: "retrying",
        attempt: 1,
        nextRetryAt: "2026-08-14T12:00:15.000Z",
        sanitizedErrorCode: "provider_timeout",
      }),
    );
    expect(
      (await orchestrator.getSnapshot(started.runId)).reports.find(
        (report) => report.kind === "trials",
      ),
    ).toMatchObject({ presentation: "Retrying", attempt: 1 });

    await expect(
      orchestrator.accept(
        event({
          jobId: trials?.jobId ?? "",
          worker: "trial-matcher",
          state: "running",
          maximumAttempts: 4,
        }),
      ),
    ).rejects.toThrow("condition_analysis_retry_budget_mismatch");
  });
});
