export const CONDITION_ANALYSIS_ORCHESTRATION_VERSION = 2;
export const CONDITION_ANALYSIS_MAX_ATTEMPTS = 3;
export const CONDITION_ANALYSIS_RETRY_DELAYS_SECONDS = [15, 60] as const;

export type ConditionAnalysisReportKind =
  | "guidelineRecommendation"
  | "guidelineAnalysis"
  | "secondOpinion"
  | "trials"
  | "molecularTumorBoard";

export type ConditionAnalysisJobState =
  | "waiting"
  | "ready"
  | "dispatching"
  | "running"
  | "retrying"
  | "completed"
  | "failed"
  | "skipped"
  | "canceled";

export type JobTransitionEventV1 = Readonly<{
  eventId: string;
  jobId: string;
  worker: string;
  state: Extract<
    ConditionAnalysisJobState,
    "running" | "retrying" | "completed" | "failed" | "canceled"
  >;
  phase: string;
  attempt: number;
  maximumAttempts: number;
  nextRetryAt: string | null;
  resultReference: string | null;
  sanitizedErrorCode: string | null;
  occurredAt: string;
}>;

export type ConditionAnalysisStartInput = Readonly<{
  patientId: string;
  requestedBy: string;
  billingUserId: string;
  patientSnapshotId: string;
  patientSnapshotHash: string;
  conditionKey: string;
  conditionLabel: string;
  pathologySourceAvailable: boolean;
  genomicsSourceAvailable: boolean;
}>;

export type ConditionAnalysisDispatch = Readonly<{
  runId: string;
  jobId: string;
  kind: ConditionAnalysisReportKind;
  patientId: string;
  patientSnapshotId: string;
  patientSnapshotHash: string;
  conditionKey: string;
  attempt: number;
  maximumAttempts: number;
}>;

export interface ConditionAnalysisDispatchAdapter {
  dispatch(job: ConditionAnalysisDispatch): Promise<void>;
}

export interface JobTransitionSink {
  publish(event: JobTransitionEventV1): Promise<void>;
}

export class InMemoryJobTransitionSink implements JobTransitionSink {
  readonly events: JobTransitionEventV1[] = [];

  async publish(event: JobTransitionEventV1): Promise<void> {
    this.events.push(event);
  }
}

export class InMemoryAnalysisDispatchAdapter
  implements ConditionAnalysisDispatchAdapter
{
  readonly jobs: ConditionAnalysisDispatch[] = [];

  async dispatch(job: ConditionAnalysisDispatch): Promise<void> {
    this.jobs.push(job);
  }
}

type InternalReport = {
  jobId: string;
  kind: ConditionAnalysisReportKind;
  status: ConditionAnalysisJobState;
  attempt: number;
  maximumAttempts: number;
  nextRetryAt: string | null;
  resultReference: string | null;
  sanitizedErrorCode: string | null;
  occurredAt: string;
  requiresPayment: boolean;
  paymentStatus: "none" | "reserved" | "charged" | "refunded";
};

type InternalRun = {
  id: string;
  input: ConditionAnalysisStartInput;
  createdAt: string;
  revision: number;
  latestPatientSnapshotHash: string;
  events: Set<string>;
  reports: Map<ConditionAnalysisReportKind, InternalReport>;
};

export type CaregiverExecutionStatus =
  | "Waiting"
  | "Running"
  | "Retrying"
  | "Complete"
  | "Needs attention";

export type ConditionAnalysisSnapshot = Readonly<{
  runId: string;
  patientId: string;
  patientSnapshotId: string;
  patientSnapshotHash: string;
  snapshotDate: string;
  conditionKey: string;
  conditionLabel: string;
  revision: number;
  status: "running" | "completed" | "partial_failed" | "failed";
  reports: ReadonlyArray<{
    kind: Exclude<ConditionAnalysisReportKind, "guidelineRecommendation">;
    status: ConditionAnalysisJobState;
    presentation: CaregiverExecutionStatus;
    attempt: number | null;
    basedOnEarlierSnapshot: boolean;
  }>;
}>;

const DEPENDENCIES: Readonly<
  Partial<Record<ConditionAnalysisReportKind, ConditionAnalysisReportKind[]>>
> = {
  guidelineAnalysis: ["guidelineRecommendation"],
  secondOpinion: ["guidelineAnalysis"],
};

const VISIBLE_REPORTS: ReadonlyArray<
  Exclude<ConditionAnalysisReportKind, "guidelineRecommendation">
> = ["guidelineAnalysis", "secondOpinion", "trials", "molecularTumorBoard"];

const TERMINAL_STATES = new Set<ConditionAnalysisJobState>([
  "completed",
  "failed",
  "skipped",
  "canceled",
]);

function initialStatus(
  kind: ConditionAnalysisReportKind,
): ConditionAnalysisJobState {
  return DEPENDENCIES[kind]?.length ? "waiting" : "ready";
}

function presentation(
  status: ConditionAnalysisJobState,
): CaregiverExecutionStatus {
  if (status === "completed") return "Complete";
  if (status === "retrying") return "Retrying";
  if (status === "running" || status === "dispatching") return "Running";
  if (status === "failed" || status === "skipped" || status === "canceled") {
    return "Needs attention";
  }
  return "Waiting";
}

function eventIsNewer(
  report: InternalReport,
  event: JobTransitionEventV1,
): boolean {
  if (event.attempt < report.attempt) return false;
  if (event.attempt > report.attempt) return true;
  return Date.parse(event.occurredAt) >= Date.parse(report.occurredAt);
}

export class ConditionAnalysisOrchestrator {
  readonly #runs = new Map<string, InternalRun>();
  readonly #runByPatient = new Map<string, string>();
  readonly #dispatches: ConditionAnalysisDispatchAdapter;
  readonly #now: () => Date;

  constructor(input: {
    dispatches: ConditionAnalysisDispatchAdapter;
    now?: () => Date;
  }) {
    this.#dispatches = input.dispatches;
    this.#now = input.now ?? (() => new Date());
  }

  async start(input: ConditionAnalysisStartInput): Promise<{
    runId: string;
    reservedReports: ConditionAnalysisReportKind[];
    dispatchedReports: ConditionAnalysisReportKind[];
  }> {
    const activeRunId = this.#runByPatient.get(input.patientId);
    if (activeRunId) {
      const active = this.#runs.get(activeRunId);
      if (active && !this.#isTerminal(active)) {
        throw new Error("condition_analysis_active_run_exists");
      }
    }

    const now = this.#now().toISOString();
    const runId = crypto.randomUUID();
    const kinds: ConditionAnalysisReportKind[] = [
      "guidelineRecommendation",
      "guidelineAnalysis",
      "secondOpinion",
      "trials",
      ...(input.pathologySourceAvailable && input.genomicsSourceAvailable
        ? (["molecularTumorBoard"] as const)
        : []),
    ];
    const reports = new Map<ConditionAnalysisReportKind, InternalReport>();
    for (const kind of kinds) {
      const requiresPayment = kind !== "guidelineRecommendation";
      reports.set(kind, {
        jobId: crypto.randomUUID(),
        kind,
        status: initialStatus(kind),
        attempt: 0,
        maximumAttempts: CONDITION_ANALYSIS_MAX_ATTEMPTS,
        nextRetryAt: null,
        resultReference: null,
        sanitizedErrorCode: null,
        occurredAt: now,
        requiresPayment,
        paymentStatus: requiresPayment ? "reserved" : "none",
      });
    }
    const run: InternalRun = {
      id: runId,
      input,
      createdAt: now,
      revision: 1,
      latestPatientSnapshotHash: input.patientSnapshotHash,
      events: new Set(),
      reports,
    };
    this.#runs.set(runId, run);
    this.#runByPatient.set(input.patientId, runId);
    const dispatchedReports = await this.#advance(run);
    return {
      runId,
      reservedReports: kinds.filter(
        (kind) => kind !== "guidelineRecommendation",
      ),
      dispatchedReports,
    };
  }

  async accept(event: JobTransitionEventV1): Promise<void> {
    const run = [...this.#runs.values()].find((candidate) =>
      [...candidate.reports.values()].some(
        (report) => report.jobId === event.jobId,
      ),
    );
    if (!run || run.events.has(event.eventId)) return;
    run.events.add(event.eventId);
    const report = [...run.reports.values()].find(
      (candidate) => candidate.jobId === event.jobId,
    );
    if (
      !report ||
      !eventIsNewer(report, event) ||
      TERMINAL_STATES.has(report.status)
    ) {
      return;
    }
    if (event.maximumAttempts !== CONDITION_ANALYSIS_MAX_ATTEMPTS) {
      throw new Error("condition_analysis_retry_budget_mismatch");
    }
    report.status = event.state;
    report.attempt = event.attempt;
    report.nextRetryAt = event.nextRetryAt;
    report.resultReference = event.resultReference;
    report.sanitizedErrorCode = event.sanitizedErrorCode;
    report.occurredAt = event.occurredAt;
    if (event.state === "completed" && report.requiresPayment) {
      report.paymentStatus = "charged";
    }
    if (event.state === "failed" || event.state === "canceled") {
      if (report.requiresPayment) report.paymentStatus = "refunded";
      this.#skipDescendants(
        run,
        report.kind,
        event.sanitizedErrorCode ?? "prerequisite_failed",
      );
    }
    run.revision += 1;
    await this.#advance(run);
  }

  async reconcile(input: {
    runId?: string;
    patientId?: string;
    currentPatientSnapshotHash?: string;
    recoveredEvents?: JobTransitionEventV1[];
  }): Promise<void> {
    for (const event of input.recoveredEvents ?? []) {
      await this.accept(event);
    }
    const run = this.#resolveRun(input.runId ?? input.patientId ?? "");
    if (!run) return;
    if (input.currentPatientSnapshotHash) {
      run.latestPatientSnapshotHash = input.currentPatientSnapshotHash;
    }
    const now = this.#now();
    for (const report of run.reports.values()) {
      if (report.status === "dispatching") {
        report.status = "ready";
      }
      if (
        report.status === "retrying" &&
        report.nextRetryAt &&
        Date.parse(report.nextRetryAt) <= now.getTime() &&
        report.attempt < report.maximumAttempts
      ) {
        report.status = "ready";
      }
      if (TERMINAL_STATES.has(report.status) && report.requiresPayment) {
        report.paymentStatus =
          report.status === "completed" ? "charged" : "refunded";
      }
    }
    run.revision += 1;
    await this.#advance(run);
  }

  async getSnapshot(
    runIdOrPatientId: string,
  ): Promise<ConditionAnalysisSnapshot> {
    const run = this.#resolveRun(runIdOrPatientId);
    if (!run) throw new Error("condition_analysis_run_not_found");
    const visible = VISIBLE_REPORTS.flatMap((kind) => {
      const report = run.reports.get(kind);
      return report ? [report] : [];
    });
    const terminal = visible.every((report) =>
      TERMINAL_STATES.has(report.status),
    );
    const completed = visible.filter(
      (report) => report.status === "completed",
    ).length;
    const failed = visible.filter(
      (report) => report.status !== "completed",
    ).length;
    return {
      runId: run.id,
      patientId: run.input.patientId,
      patientSnapshotId: run.input.patientSnapshotId,
      patientSnapshotHash: run.input.patientSnapshotHash,
      snapshotDate: run.createdAt,
      conditionKey: run.input.conditionKey,
      conditionLabel: run.input.conditionLabel,
      revision: run.revision,
      status: !terminal
        ? "running"
        : completed === visible.length
          ? "completed"
          : completed > 0 && failed > 0
            ? "partial_failed"
            : "failed",
      reports: visible.map((report) => ({
        kind: report.kind as Exclude<
          ConditionAnalysisReportKind,
          "guidelineRecommendation"
        >,
        status: report.status,
        presentation: presentation(report.status),
        attempt: report.status === "retrying" ? report.attempt : null,
        basedOnEarlierSnapshot:
          run.latestPatientSnapshotHash !== run.input.patientSnapshotHash,
      })),
    };
  }

  #resolveRun(runIdOrPatientId: string): InternalRun | undefined {
    return (
      this.#runs.get(runIdOrPatientId) ??
      this.#runs.get(this.#runByPatient.get(runIdOrPatientId) ?? "")
    );
  }

  #dependenciesSatisfied(
    run: InternalRun,
    kind: ConditionAnalysisReportKind,
  ): boolean {
    return (DEPENDENCIES[kind] ?? []).every(
      (dependency) => run.reports.get(dependency)?.status === "completed",
    );
  }

  async #advance(run: InternalRun): Promise<ConditionAnalysisReportKind[]> {
    const dispatched: ConditionAnalysisReportKind[] = [];
    for (const report of run.reports.values()) {
      if (
        report.status === "waiting" &&
        this.#dependenciesSatisfied(run, report.kind)
      ) {
        report.status = "ready";
      }
      if (report.status !== "ready") continue;
      report.status = "dispatching";
      report.attempt += 1;
      try {
        await this.#dispatches.dispatch({
          runId: run.id,
          jobId: report.jobId,
          kind: report.kind,
          patientId: run.input.patientId,
          patientSnapshotId: run.input.patientSnapshotId,
          patientSnapshotHash: run.input.patientSnapshotHash,
          conditionKey: run.input.conditionKey,
          attempt: report.attempt,
          maximumAttempts: report.maximumAttempts,
        });
        report.status = "running";
        dispatched.push(report.kind);
      } catch {
        report.attempt -= 1;
        report.sanitizedErrorCode = "dispatch_interrupted";
      }
    }
    return dispatched;
  }

  #skipDescendants(
    run: InternalRun,
    failedKind: ConditionAnalysisReportKind,
    errorCode: string,
  ): void {
    for (const report of run.reports.values()) {
      if (!(DEPENDENCIES[report.kind] ?? []).includes(failedKind)) continue;
      if (TERMINAL_STATES.has(report.status)) continue;
      report.status = "skipped";
      report.sanitizedErrorCode = errorCode;
      if (report.requiresPayment) report.paymentStatus = "refunded";
      this.#skipDescendants(run, report.kind, errorCode);
    }
  }

  #isTerminal(run: InternalRun): boolean {
    return [...run.reports.values()]
      .filter((report) => report.kind !== "guidelineRecommendation")
      .every((report) => TERMINAL_STATES.has(report.status));
  }
}

export function createInMemoryConditionAnalysisOrchestrator(input?: {
  dispatches?: ConditionAnalysisDispatchAdapter;
  transitions?: JobTransitionSink;
  now?: () => Date;
}): ConditionAnalysisOrchestrator {
  return new ConditionAnalysisOrchestrator({
    dispatches: input?.dispatches ?? new InMemoryAnalysisDispatchAdapter(),
    now: input?.now,
  });
}
