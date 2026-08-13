export const ANALYSIS_REPORT_ENGINES = [
  "guideline",
  "second_opinion",
  "trial_matcher",
  "deep_search",
  "molecular_tumor_board",
] as const;

export type AnalysisReportEngine = (typeof ANALYSIS_REPORT_ENGINES)[number];

export type AnalysisReportCompatibility = "current" | "legacy" | "unsupported";

export type AnalysisReportVersions = {
  promptVersion: number;
  schemaVersion: number;
};

export const ANALYSIS_REPORT_CURRENT_VERSIONS = {
  guideline: { promptVersion: 2, schemaVersion: 2 },
  second_opinion: { promptVersion: 2, schemaVersion: 2 },
  trial_matcher: { promptVersion: 2, schemaVersion: 2 },
  deep_search: { promptVersion: 2, schemaVersion: 2 },
  molecular_tumor_board: { promptVersion: 6, schemaVersion: 2 },
} as const satisfies Record<AnalysisReportEngine, AnalysisReportVersions>;

export const ANALYSIS_REPORT_V2_FLAGS = {
  guideline: "ANALYSIS_REPORT_V2_GUIDELINE",
  second_opinion: "ANALYSIS_REPORT_V2_SECOND_OPINION",
  trial_matcher: "ANALYSIS_REPORT_V2_TRIAL_MATCHER",
  deep_search: "ANALYSIS_REPORT_V2_DEEP_SEARCH",
  molecular_tumor_board: "ANALYSIS_REPORT_V2_MTB",
} as const satisfies Record<AnalysisReportEngine, string>;

export type AnalysisReportFlagEnv = Partial<
  Record<(typeof ANALYSIS_REPORT_V2_FLAGS)[AnalysisReportEngine], string>
>;

export function getAnalysisReportVersions(
  engine: AnalysisReportEngine,
): AnalysisReportVersions {
  return { ...ANALYSIS_REPORT_CURRENT_VERSIONS[engine] };
}

function normalizePersistedVersion(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : 1;
}

export function resolveAnalysisReportCompatibility(
  engine: AnalysisReportEngine,
  versions: {
    promptVersion?: unknown;
    schemaVersion?: unknown;
  },
): AnalysisReportVersions & {
  compatibility: AnalysisReportCompatibility;
  upgradeEligible: boolean;
  targetPromptVersion: number;
  targetSchemaVersion: number;
} {
  const promptVersion = normalizePersistedVersion(versions.promptVersion);
  const schemaVersion = normalizePersistedVersion(versions.schemaVersion);
  const target = getAnalysisReportVersions(engine);

  const compatibility: AnalysisReportCompatibility =
    promptVersion === target.promptVersion &&
    schemaVersion === target.schemaVersion
      ? "current"
      : promptVersion > target.promptVersion ||
          schemaVersion > target.schemaVersion
        ? "unsupported"
        : "legacy";

  return {
    promptVersion,
    schemaVersion,
    compatibility,
    upgradeEligible: compatibility === "legacy",
    targetPromptVersion: target.promptVersion,
    targetSchemaVersion: target.schemaVersion,
  };
}

export function isAnalysisReportV2Enabled(
  env: AnalysisReportFlagEnv | object,
  engine: AnalysisReportEngine,
): boolean {
  return (
    (
      env as Partial<
        Record<(typeof ANALYSIS_REPORT_V2_FLAGS)[AnalysisReportEngine], unknown>
      >
    )[ANALYSIS_REPORT_V2_FLAGS[engine]] === "true"
  );
}

export function getRequestedAnalysisReportVersions(
  env: AnalysisReportFlagEnv | object,
  engine: AnalysisReportEngine,
): AnalysisReportVersions {
  return isAnalysisReportV2Enabled(env, engine)
    ? getAnalysisReportVersions(engine)
    : { promptVersion: 1, schemaVersion: 1 };
}

export function isAnalysisReportEngine(
  value: unknown,
): value is AnalysisReportEngine {
  return ANALYSIS_REPORT_ENGINES.includes(value as AnalysisReportEngine);
}
