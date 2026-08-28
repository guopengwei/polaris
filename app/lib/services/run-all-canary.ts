export type RunAllOrchestrationVersion = 1 | 2;

const CANARY_BUCKET_COUNT = 100;

/**
 * Stable FNV-1a bucketing keeps one patient on the same orchestration version
 * across retries without persisting or emitting the patient identifier.
 */
export function getRunAllCanaryBucket(patientId: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(patientId)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % CANARY_BUCKET_COUNT;
}

function parseCanaryPercent(value: string | undefined): number {
  // A missing percentage preserves the original boolean flag contract during
  // a rolling app/config deployment. Checked-in configs always set a value.
  if (value === undefined) return 100;
  if (!/^\d{1,3}$/u.test(value)) {
    throw new Error("run_all_orchestration_v2_percent_invalid");
  }
  const percent = Number(value);
  if (percent < 0 || percent > 100) {
    throw new Error("run_all_orchestration_v2_percent_invalid");
  }
  return percent;
}

export function resolveRunAllOrchestrationVersion(input: {
  patientId: string;
  enabled: string | undefined;
  percent: string | undefined;
}): RunAllOrchestrationVersion {
  if (input.enabled !== "true") return 1;
  const percent = parseCanaryPercent(input.percent);
  if (percent === 100) return 2;
  if (percent === 0) return 1;
  return getRunAllCanaryBucket(input.patientId) < percent ? 2 : 1;
}
