import type { CoverageManifest, RegistryVersion } from "./contracts";

export interface RetrievalLaneResult {
  id: string;
  normalizedQueryDigest: string;
  pagesFetched: number;
  records: RegistryVersion[];
  retries: number;
  stoppingReason: "source-exhausted" | "upstream-failure" | "declared-limit";
  failure: string | null;
}

export interface RegistrySourceAdmission {
  source: string;
  permittedUse: "trial-discovery";
  approvedBy: string;
  approvedAt: string;
  legalEvidenceId: string;
  refreshExpectationHours: number;
  accountableOwner: string;
  enabled: boolean;
}

export function validateSourceAdmission(
  admission: RegistrySourceAdmission,
): void {
  if (
    !admission.enabled ||
    !admission.approvedBy ||
    !admission.approvedAt ||
    !admission.legalEvidenceId ||
    !admission.accountableOwner ||
    admission.refreshExpectationHours <= 0
  ) {
    throw new Error("registry-source-not-admitted");
  }
}

export function generateCandidateCorpus(input: {
  source: string;
  startedAt: string;
  completedAt?: string;
  lanes: RetrievalLaneResult[];
}): {
  registryVersions: RegistryVersion[];
  coverage: CoverageManifest;
  laneProvenanceByRegistryVersion: Record<string, string[]>;
} {
  if (
    input.lanes.some(
      (lane) => !/^sha256:[a-f0-9]{64}$/i.test(lane.normalizedQueryDigest),
    )
  ) {
    throw new Error("coverage-query-must-be-digested");
  }
  const versions = new Map<string, RegistryVersion>();
  const laneProvenance = new Map<string, Set<string>>();
  for (const lane of input.lanes) {
    for (const version of lane.records) {
      const existing = versions.get(version.id);
      if (existing && existing.payloadDigest !== version.payloadDigest) {
        throw new Error("registry-version-id-digest-conflict");
      }
      versions.set(version.id, version);
      const lanes = laneProvenance.get(version.id) ?? new Set<string>();
      lanes.add(lane.id);
      laneProvenance.set(version.id, lanes);
    }
  }
  const failures = input.lanes.flatMap((lane) =>
    lane.failure ? [`${lane.id}: ${lane.failure}`] : [],
  );
  const limits = input.lanes.flatMap((lane) =>
    lane.stoppingReason === "declared-limit"
      ? [`${lane.id}: declared retrieval limit reached`]
      : [],
  );
  const allFailed =
    input.lanes.length > 0 &&
    input.lanes.every((lane) => lane.failure && lane.records.length === 0);
  const status = allFailed
    ? "failed"
    : failures.length > 0 || limits.length > 0 || !input.completedAt
      ? "partial"
      : "complete";
  return {
    registryVersions: Array.from(versions.values()).sort((left, right) =>
      left.id.localeCompare(right.id),
    ),
    coverage: {
      source: input.source,
      status,
      queries: input.lanes.map((lane) => lane.normalizedQueryDigest),
      pagesFetched: input.lanes.reduce(
        (total, lane) => total + lane.pagesFetched,
        0,
      ),
      recordsSeen: input.lanes.reduce(
        (total, lane) => total + lane.records.length,
        0,
      ),
      retainedRecords: versions.size,
      retries: input.lanes.reduce((total, lane) => total + lane.retries, 0),
      limits,
      failures,
      startedAt: input.startedAt,
      completedAt: input.completedAt,
    },
    laneProvenanceByRegistryVersion: Object.fromEntries(
      Array.from(
        laneProvenance,
        ([versionId, lanes]) => [versionId, Array.from(lanes).sort()] as const,
      ).sort((left, right) => left[0].localeCompare(right[0])),
    ),
  };
}
