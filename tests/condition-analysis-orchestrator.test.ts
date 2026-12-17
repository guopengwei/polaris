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
  it("dispatches independent roots from one snapshot and releases guideline analysis after selection", async () => {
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
      [
        "guidelineRecommendation",
        "molecularTumorBoard",
        "secondOpinion",
        "trials",
      ].sort(),
    );

    let snapshot = await orchestrator.getSnapshot(started.runId);
    const analysis = snapshot.reports.find(
      (report) => report.kind === "guidelineAnalysis",
    );
    const opinion = snapshot.reports.find(
      (report) => report.kind === "secondOpinion",
    );
    expect(analysis?.status).toBe("waiting");
    expect(opinion?.status).toBe("running");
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
    ).toBe("running");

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
    ).toBe("running");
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

  it("reconciles a lost event and dispatch interruption without changing the pinned snapshot", async () => {
    const dispatched = new InMemoryAnalysisDispatchAdapter();
    let interruptRecommendation = true;
    const orchestrator = createInMemoryConditionAnalysisOrchestrator({
      dispatches: {
        async dispatch(job) {
          if (
            job.kind === "guidelineRecommendation" &&
            interruptRecommendation
          ) {
            interruptRecommendation = false;
            throw new Error("dispatch interrupted");
          }
          await dispatched.dispatch(job);
        },
      },
      now: () => startedAt,
    });
    const input = {
      patientId: "patient-reconcile",
      requestedBy: "caregiver-1",
      billingUserId: "caregiver-1",
      patientSnapshotId: "snapshot-pinned",
      patientSnapshotHash: "sha256:pinned",
      conditionKey: "ovarian-cancer",
      conditionLabel: "Ovarian cancer",
      pathologySourceAvailable: false,
      genomicsSourceAvailable: false,
    } as const;
    const started = await orchestrator.start(input);

    await expect(orchestrator.start(input)).rejects.toThrow(
      "condition_analysis_active_run_exists",
    );
    expect(started.dispatchedReports.sort()).toEqual([
      "secondOpinion",
      "trials",
    ]);

    await orchestrator.reconcile({
      runId: started.runId,
      currentPatientSnapshotHash: "sha256:newer",
    });
    const recommendation = dispatched.jobs.find(
      (job) => job.kind === "guidelineRecommendation",
    );
    expect(recommendation).toMatchObject({
      attempt: 1,
      patientSnapshotHash: "sha256:pinned",
    });
    expect(
      (await orchestrator.getSnapshot(started.runId)).reports.every(
        (report) => report.basedOnEarlierSnapshot,
      ),
    ).toBe(true);

    await orchestrator.reconcile({
      runId: started.runId,
      recoveredEvents: [
        event({
          eventId: "lost-recommendation-completion",
          jobId: recommendation?.jobId ?? "",
          worker: "guideline",
          state: "completed",
          resultReference: "guideline:ovarian",
        }),
      ],
    });
    const analysis = dispatched.jobs.find(
      (job) => job.kind === "guidelineAnalysis",
    );
    expect(analysis).toBeTruthy();

    await orchestrator.accept(
      event({
        eventId: "analysis-complete",
        jobId: analysis?.jobId ?? "",
        worker: "guideline",
        state: "completed",
        occurredAt: "2026-08-14T12:00:02.000Z",
        resultReference: "report:analysis",
      }),
    );
    await orchestrator.accept(
      event({
        eventId: "late-analysis-running",
        jobId: analysis?.jobId ?? "",
        worker: "guideline",
        state: "running",
        occurredAt: "2026-08-14T12:00:01.000Z",
      }),
    );
    expect(
      (await orchestrator.getSnapshot(started.runId)).reports.find(
        (report) => report.kind === "guidelineAnalysis",
      )?.status,
    ).toBe("completed");

    const opinion = dispatched.jobs.find((job) => job.kind === "secondOpinion");
    const trials = dispatched.jobs.find((job) => job.kind === "trials");
    for (const job of [opinion, trials]) {
      await orchestrator.accept(
        event({
          jobId: job?.jobId ?? "",
          worker: job?.kind === "trials" ? "trial-matcher" : "second-opinion",
          state: "completed",
          resultReference: `report:${job?.kind ?? "unknown"}`,
        }),
      );
    }
    expect((await orchestrator.getSnapshot(started.runId)).status).toBe(
      "completed",
    );
  });
});
