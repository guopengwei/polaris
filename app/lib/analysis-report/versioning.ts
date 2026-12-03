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

export const COMPACT_TRIAL_SCREENING_PROMPT_VERSION = 4;

export const ANALYSIS_REPORT_CURRENT_VERSIONS = {
  guideline: { promptVersion: 2, schemaVersion: 2 },
  second_opinion: { promptVersion: 4, schemaVersion: 2 },
  trial_matcher: {
    promptVersion: COMPACT_TRIAL_SCREENING_PROMPT_VERSION,
    schemaVersion: 2,
  },
  deep_search: { promptVersion: 5, schemaVersion: 2 },
  molecular_tumor_board: { promptVersion: 7, schemaVersion: 2 },
} as const satisfies Record<AnalysisReportEngine, AnalysisReportVersions>;

export const ANALYSIS_REPORT_V2_FLAGS = {
  guideline: "ANALYSIS_REPORT_V2_GUIDELINE",
  second_opinion: "ANALYSIS_REPORT_V2_SECOND_OPINION",
  trial_matcher: "ANALYSIS_REPORT_V2_TRIAL_MATCHER",
  deep_search: "ANALYSIS_REPORT_V2_DEEP_SEARCH",
  molecular_tumor_board: "ANALYSIS_REPORT_V2_MTB",
} as const satisfies Record<AnalysisReportEngine, string>;

const GROUNDED_EVIDENCE_FLAGS = {
  second_opinion: "GROUNDED_EVIDENCE_V1_SECOND_OPINION",
  deep_search: "GROUNDED_EVIDENCE_V1_DEEP_SEARCH",
  molecular_tumor_board: "GROUNDED_EVIDENCE_V1_MTB",
} as const;

const PRE_GROUNDED_PROMPT_VERSIONS = {
  second_opinion: 2,
  deep_search: 2,
  molecular_tumor_board: 6,
} as const;

export type AnalysisReportFlagEnv = Partial<
  Record<
    | (typeof ANALYSIS_REPORT_V2_FLAGS)[AnalysisReportEngine]
    | (typeof GROUNDED_EVIDENCE_FLAGS)[keyof typeof GROUNDED_EVIDENCE_FLAGS],
    string
  >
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
  const transitionalPromptVersion =
    engine in PRE_GROUNDED_PROMPT_VERSIONS
      ? PRE_GROUNDED_PROMPT_VERSIONS[
          engine as keyof typeof PRE_GROUNDED_PROMPT_VERSIONS
        ]
      : null;

  const compatibility: AnalysisReportCompatibility =
    schemaVersion === target.schemaVersion &&
    (promptVersion === target.promptVersion ||
      promptVersion === transitionalPromptVersion ||
      (engine === "trial_matcher" && [2, 3].includes(promptVersion)) ||
      (engine === "molecular_tumor_board" && [6, 7, 8].includes(promptVersion)))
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
  if (!isAnalysisReportV2Enabled(env, engine)) {
    return { promptVersion: 1, schemaVersion: 1 };
  }
  if (
    engine === "molecular_tumor_board" &&
    (env as Record<string, unknown>).MTB_STRUCTURED_RESULT_V1 === "true"
  )
    return { promptVersion: 8, schemaVersion: 2 };
  if (engine in GROUNDED_EVIDENCE_FLAGS) {
    const groundedEngine = engine as keyof typeof GROUNDED_EVIDENCE_FLAGS;
    const flag = GROUNDED_EVIDENCE_FLAGS[groundedEngine];
    if ((env as Record<string, unknown>)[flag] !== "true") {
      return {
        promptVersion: PRE_GROUNDED_PROMPT_VERSIONS[groundedEngine],
        schemaVersion: 2,
      };
    }
  }
  return getAnalysisReportVersions(engine);
}

export function isAnalysisReportEngine(
  value: unknown,
): value is AnalysisReportEngine {
  return ANALYSIS_REPORT_ENGINES.includes(value as AnalysisReportEngine);
}
