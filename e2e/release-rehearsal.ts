export type RehearsalState = {
  activeId: string;
  previousId: string | null;
  revision: number;
  mode: string;
  scope: string | null;
  reason: string | null;
};

const pending = "staging-rehearsal-in-progress:";
const restored = "staging-rehearsal-restored:";

export function rehearseRelease(
  baseline: RehearsalState,
  targetId: string,
  operations: {
    record: (data: object) => Promise<void>;
    change: (change: {
      targetId: string;
      expectedActiveId: string | null;
      expectedRevision: number;
      reason: string;
    }) => Promise<void>;
    read: () => Promise<RehearsalState>;
  },
) {
  const alreadyRestored =
    baseline.previousId === targetId &&
    baseline.reason?.startsWith(`${restored}${targetId}:`);
  if (alreadyRestored) return Promise.resolve();
  if (baseline.reason?.startsWith(pending))
    throw new Error(
      "Previous staging rehearsal still owns the pointer; reconcile its audited baseline before continuing.",
    );
  if (
    baseline.scope !== "future_runs_only" &&
    !(baseline.mode === "legacy" && baseline.revision === 0)
  )
    throw new Error(
      "Staging rehearsal requires a legacy or future-only baseline to preserve broad-refresh work.",
    );

  const reason = `${pending}${baseline.activeId}:${baseline.revision}`;
  const restoreReason = `${restored}${targetId}:${baseline.revision}`;
  const ownsPointer = (state: RehearsalState) =>
    state.activeId === targetId &&
    state.previousId === baseline.activeId &&
    state.revision === baseline.revision + 1 &&
    state.reason === reason &&
    state.scope === "future_runs_only";
  const unchanged = (state: RehearsalState) =>
    state.activeId === baseline.activeId &&
    state.revision === baseline.revision;

  return execute();
  async function execute() {
    await operations.record({ baseline, targetId, reason, restoreReason });
    let activationFailure: unknown;
    try {
      await operations.change({
        targetId,
        expectedActiveId: baseline.revision === 0 ? null : baseline.activeId,
        expectedRevision: baseline.revision,
        reason,
      });
      if (!ownsPointer(await operations.read())) {
        throw new Error(
          "The expected staging rehearsal activation was not observed.",
        );
      }
    } catch (error) {
      activationFailure =
        error ?? new Error("The staging activation result is unknown.");
    }
    // Read the persisted pointer even if submit threw (lost acknowledgment).
    // Do not overwrite a concurrent operator who has already taken ownership.
    try {
      await recover();
    } catch (error) {
      throw new Error(
        "Staging rehearsal recovery blocked; inspect the saved baseline and live revision before any manual change.",
        {
          cause: activationFailure
            ? new AggregateError([activationFailure, error])
            : error,
        },
      );
    }
    if (activationFailure) throw activationFailure;
  }

  async function recover() {
    const live = await operations.read();
    if (!ownsPointer(live)) {
      if (unchanged(live)) return;
      throw new Error(
        "The pointer changed independently; automatic recovery left it untouched.",
      );
    }
    let restoreSubmissionError: unknown;
    try {
      await operations.change({
        targetId: baseline.activeId,
        expectedActiveId: targetId,
        expectedRevision: live.revision,
        reason: restoreReason,
      });
    } catch (error) {
      restoreSubmissionError = error;
    }
    const observed = await operations.read();
    if (
      observed.activeId !== baseline.activeId ||
      observed.revision !== baseline.revision + 2 ||
      observed.scope !== "future_runs_only" ||
      observed.reason !== restoreReason
    ) {
      throw new Error("The baseline rollback could not be verified.", {
        cause: restoreSubmissionError,
      });
    }
  }
}
