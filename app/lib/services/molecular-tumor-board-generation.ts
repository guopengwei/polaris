import { buildVersionedAnalysisKey } from "~/lib/analysis-report/prompt-contract";

const PROMPT_VERSION = 5 as const;
const ENHANCED_PROMPT_VERSION = 6 as const;
const GROUNDED_PROMPT_VERSION = 7 as const;
const LEGACY_PROMPT_VERSION = 4 as const;

function readFeatureFlag(env: Env, name: string): string | undefined {
  const value = (env as unknown as Record<string, unknown>)[name];
  return typeof value === "string" ? value : undefined;
}

function isFeatureFlagEnabled(value: string | undefined, defaultValue = true) {
  if (!value) return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (["0", "false", "off", "no", "disabled"].includes(normalized)) {
    return false;
  }
  if (["1", "true", "on", "yes", "enabled"].includes(normalized)) {
    return true;
  }
  return defaultValue;
}

export function resolveMolecularTumorBoardReportVersions(env: Env): {
  promptVersion: 4 | 5 | 6 | 7;
  schemaVersion: 1 | 2;
} {
  if (!isFeatureFlagEnabled(readFeatureFlag(env, "MTB_PROMPT_V5"), true)) {
    return { promptVersion: LEGACY_PROMPT_VERSION, schemaVersion: 1 };
  }
  if (readFeatureFlag(env, "ANALYSIS_REPORT_V2_MTB") === "true") {
    return {
      promptVersion:
        readFeatureFlag(env, "GROUNDED_EVIDENCE_V1_MTB") === "true"
          ? GROUNDED_PROMPT_VERSION
          : ENHANCED_PROMPT_VERSION,
      schemaVersion: 2,
    };
  }
  return { promptVersion: PROMPT_VERSION, schemaVersion: 1 };
}

export function isTerminalMolecularTumorBoardJobStatus(status: string) {
  return ["completed", "failed", "canceled"].includes(status);
}

export function buildMolecularTumorBoardGenerationIdentity(input: {
  promptVersion: number;
  schemaVersion: number;
  inputHash: string;
  language: string;
  audience: string;
  taskId: string;
  replacesFailedTask: boolean;
}) {
  const generationKey = buildVersionedAnalysisKey({
    engine: "molecular_tumor_board",
    promptVersion: input.promptVersion,
    schemaVersion: input.schemaVersion,
    inputHash: input.inputHash,
    language: input.language,
    audience: input.audience,
  });
  const retrySuffix = input.replacesFailedTask ? `:retry-${input.taskId}` : "";
  return {
    idempotencyKey: `${input.inputHash}${retrySuffix}`,
    generationKey: `${generationKey}${retrySuffix}`,
  };
}
