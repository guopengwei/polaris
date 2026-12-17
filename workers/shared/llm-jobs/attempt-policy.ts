/** Multi-phase trial continuations share the search attempt. Only their
 * failed reschedules advance it; a standalone assessment is its own job. */
export function consumesClaimAttempt(job: {
  worker: string;
  jobType?: string;
  phase?: string;
}) {
  return !(
    job.worker === "trial-matcher" &&
    job.jobType === "trial-matching" &&
    (job.phase === "assess" || job.phase === "finalize")
  );
}

type ClaimIdentity = {
  worker: string;
  jobType?: string;
  phase?: string;
  dispatchGeneration?: number;
};
/** The failed-claim path must not apply the incoming attempt policy to a
 * newer generation or a different phase of a multi-phase execution. */
export function matchesClaimIdentity(
  input: ClaimIdentity,
  current: ClaimIdentity,
) {
  return (
    input.worker === current.worker &&
    (input.jobType === undefined || input.jobType === current.jobType) &&
    (input.phase === undefined || input.phase === current.phase) &&
    (input.dispatchGeneration === undefined ||
      input.dispatchGeneration === current.dispatchGeneration)
  );
}
